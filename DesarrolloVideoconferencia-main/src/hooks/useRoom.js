import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export function useRoom({ roomId, userId, userName }) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [messages, setMessages] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState(null);

  const peerConnections = useRef({});
  const channelRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const pendingCandidates = useRef({});
  const initializedRef = useRef(false);

  const broadcastSignal = useCallback((payload) => {
    if (!channelRef.current) return;
    channelRef.current.send({
      type: 'broadcast',
      event: 'signal',
      payload,
    });
  }, []);

  const addPendingCandidates = useCallback(async (pc, peerId) => {
    const queued = pendingCandidates.current[peerId] || [];
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (_) {}
    }
    pendingCandidates.current[peerId] = [];
  }, []);

  const createPeerConnection = useCallback(
    (peerId, peerName) => {
      if (peerConnections.current[peerId]) return peerConnections.current[peerId];

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnections.current[peerId] = pc;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        setRemoteStreams((prev) => ({
          ...prev,
          [peerId]: { stream, userName: peerName },
        }));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          broadcastSignal({
            type: 'ice-candidate',
            candidate: event.candidate,
            from: userId,
            to: peerId,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
          setRemoteStreams((prev) => {
            const next = { ...prev };
            delete next[peerId];
            return next;
          });
          delete peerConnections.current[peerId];
        }
      };

      return pc;
    },
    [userId, broadcastSignal],
  );

  const handleSignal = useCallback(
    async (payload) => {
      const { type, from, to, sdp, candidate, userName: senderName } = payload;
      if (to !== userId) return;

      if (type === 'offer') {
        const pc = createPeerConnection(from, senderName);
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await addPendingCandidates(pc, from);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          broadcastSignal({
            type: 'answer',
            sdp: answer,
            from: userId,
            to: from,
            userName,
          });
        } catch (err) {
          console.error('Error handling offer:', err);
        }
      } else if (type === 'answer') {
        const pc = peerConnections.current[from];
        if (pc) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            await addPendingCandidates(pc, from);
          } catch (err) {
            console.error('Error handling answer:', err);
          }
        }
      } else if (type === 'ice-candidate') {
        const pc = peerConnections.current[from];
        if (pc && pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (_) {}
        } else {
          if (!pendingCandidates.current[from]) pendingCandidates.current[from] = [];
          pendingCandidates.current[from].push(candidate);
        }
      }
    },
    [userId, userName, createPeerConnection, broadcastSignal, addPendingCandidates],
  );

  const sendOffer = useCallback(
    async (peerId, peerName) => {
      const pc = createPeerConnection(peerId, peerName);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        broadcastSignal({
          type: 'offer',
          sdp: offer,
          from: userId,
          to: peerId,
          userName,
        });
      } catch (err) {
        console.error('Error creating offer:', err);
      }
    },
    [userId, userName, createPeerConnection, broadcastSignal],
  );

  useEffect(() => {
    // Guard: Don't initialize without valid roomId and userId
    if (!roomId || !userId) {
      setIsConnecting(false);
      return;
    }

    if (initializedRef.current) return;
    initializedRef.current = true;

    let stream = null;

    const init = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        setLocalStream(stream);
      } catch (videoErr) {
        console.warn('Video access denied, trying audio only:', videoErr);
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          localStreamRef.current = stream;
          setLocalStream(stream);
          setIsCameraOff(true);
        } catch (audioErr) {
          console.error('Media access denied:', audioErr);
          setError('No se pudo acceder a la camara o microfono');
          setIsConnecting(false);
          return;
        }
      }

      const channel = supabase.channel(`room:${roomId}`, {
        config: { presence: { key: userId } },
      });
      channelRef.current = channel;

      channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const peers = Object.entries(state)
          .filter(([id]) => id !== userId)
          .map(([id, presences]) => ({
            userId: id,
            userName: presences[0]?.userName || 'Participant',
          }));
        setParticipants(peers);
      });

      channel.on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (key === userId) return;
        const peerName = newPresences[0]?.userName || 'Participant';
        if (userId > key) {
          setTimeout(() => sendOffer(key, peerName), 800);
        }
      });

      channel.on('presence', { event: 'leave' }, ({ key }) => {
        setRemoteStreams((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        if (peerConnections.current[key]) {
          peerConnections.current[key].close();
          delete peerConnections.current[key];
        }
        setParticipants((prev) => prev.filter((p) => p.userId !== key));
      });

      channel.on('broadcast', { event: 'signal' }, ({ payload }) => {
        handleSignal(payload);
      });

      channel.on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (payload.userId !== userId) {
          setMessages((prev) => [...prev, payload]);
        }
      });

      await channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ userName, userId });
          setIsConnecting(false);

          const history = await supabase
            .from('chat_messages')
            .select('*')
            .eq('room_id', roomId)
            .order('created_at', { ascending: true })
            .limit(100);
          if (history.data) {
            setMessages(
              history.data.map((m) => ({
                id: m.id,
                userId: m.user_id,
                userName: m.user_name,
                text: m.message,
                createdAt: m.created_at,
              })),
            );
          }
        } else if (status === 'CHANNEL_ERROR') {
          setError('Error al conectar con la sala');
          setIsConnecting(false);
        }
      });
    };

    init();

    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (screenStreamRef.current) screenStreamRef.current.getTracks().forEach((t) => t.stop());
      Object.values(peerConnections.current).forEach((pc) => pc.close());
      peerConnections.current = {};
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      initializedRef.current = false;
    };
  }, [roomId, userId, userName, sendOffer, handleSignal]);

  const toggleMute = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsMuted(!track.enabled);
    }
  }, []);

  const toggleCamera = useCallback(() => {
    if (isScreenSharing) return;
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsCameraOff(!track.enabled);
    }
  }, [isScreenSharing]);

  const toggleScreenShare = useCallback(async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        for (const pc of Object.values(peerConnections.current)) {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) await sender.replaceTrack(screenTrack);
        }

        const audioTracks = localStreamRef.current?.getAudioTracks() || [];
        const displayStream = new MediaStream([screenTrack, ...audioTracks]);
        setLocalStream(displayStream);
        setIsScreenSharing(true);
        setIsCameraOff(false);

        screenTrack.onended = () => {
          stopScreenShare();
        };
      } catch (err) {
        if (err.name !== 'NotAllowedError') console.error('Screen share error:', err);
      }
    } else {
      stopScreenShare();
    }
  }, [isScreenSharing]);

  const stopScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }

    try {
      const newCameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
      const cameraTrack = newCameraStream.getVideoTracks()[0];

      for (const pc of Object.values(peerConnections.current)) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) await sender.replaceTrack(cameraTrack);
      }

      const oldCamera = localStreamRef.current?.getVideoTracks()[0];
      if (oldCamera) {
        localStreamRef.current.removeTrack(oldCamera);
        oldCamera.stop();
      }
      localStreamRef.current?.addTrack(cameraTrack);
      setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
    } catch (_) {}

    setIsScreenSharing(false);
  }, []);

  const sendMessage = useCallback(
    async (text) => {
      if (!text.trim() || !roomId || !userId) return;
      const id = crypto.randomUUID();
      const message = {
        id,
        userId,
        userName,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, message]);

      channelRef.current?.send({
        type: 'broadcast',
        event: 'chat',
        payload: message,
      });

      await supabase.from('chat_messages').insert({
        id,
        room_id: roomId,
        user_id: userId,
        user_name: userName,
        message: text.trim(),
      });
    },
    [userId, userName, roomId],
  );

  const leaveRoom = useCallback(() => {
    if (localStreamRef.current) localStreamRef.current.getTracks().forEach((t) => t.stop());
    if (screenStreamRef.current) screenStreamRef.current.getTracks().forEach((t) => t.stop());
    Object.values(peerConnections.current).forEach((pc) => pc.close());
    peerConnections.current = {};
    if (channelRef.current) supabase.removeChannel(channelRef.current);
  }, []);

  return {
    localStream,
    remoteStreams,
    messages,
    participants,
    isMuted,
    isCameraOff,
    isScreenSharing,
    isConnecting,
    error,
    toggleMute,
    toggleCamera,
    toggleScreenShare,
    sendMessage,
    leaveRoom,
  };
}
