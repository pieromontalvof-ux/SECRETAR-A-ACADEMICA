import { useState, useEffect, useRef, useCallback } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import LoginIcon from '@mui/icons-material/Login';
import AddIcon from '@mui/icons-material/Add';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import GavelIcon from '@mui/icons-material/Gavel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import VideoGrid from '../components/VideoGrid';
import ControlsBar from '../components/ControlsBar';
import ChatPanel from '../components/ChatPanel';
import { useRoom } from '../hooks/useRoom';

function generateCode() {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const segment = () => Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${segment()}-${segment()}-${segment()}`;
}

const STATUS_LABELS = {
  pending: 'Pendiente',
  active: 'Activa',
  ended: 'Finalizada',
  voting: 'En votacion',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  standby: 'En espera',
};

export default function SesionPage() {
  const { profile, canCreateMeetings, isDean } = useAuth();
  const [view, setView] = useState('landing');
  const [meeting, setMeeting] = useState(null);
  const [roomCode, setRoomCode] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showVoting, setShowVoting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [mediaPermissionGranted, setMediaPermissionGranted] = useState(false);

  // Voting state
  const [resolutions, setResolutions] = useState([]);
  const [activeResolution, setActiveResolution] = useState(null);
  const [userVote, setUserVote] = useState(null);
  const [justification, setJustification] = useState('');
  const [votes, setVotes] = useState([]);
  const [voteDialog, setVoteDialog] = useState(false);
  const [newResolution, setNewResolution] = useState({ title: '', description: '' });

  const userId = profile?.id || '';
  const userName = profile?.display_name || 'Usuario';

  // Only initialize useRoom when we have an active meeting and are in-call
  const shouldConnect = view === 'in-call' && meeting?.room_code && userId;
  const roomState = useRoom({
    roomId: shouldConnect ? meeting?.room_code : '',
    userId: shouldConnect ? userId : '',
    userName: shouldConnect ? userName : '',
  });

  const {
    localStream,
    remoteStreams,
    messages,
    participants,
    isMuted,
    isCameraOff,
    isScreenSharing,
    isConnecting,
    error: roomError,
    toggleMute,
    toggleCamera,
    toggleScreenShare,
    sendMessage,
    leaveRoom,
  } = roomState;

  const prevMessageCount = useRef(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const messageCount = messages.length;
  if (messageCount > prevMessageCount.current && !showChat) {
    setUnreadCount((c) => c + (messageCount - prevMessageCount.current));
  }
  prevMessageCount.current = messageCount;

  const fetchResolutions = useCallback(async () => {
    if (!meeting) return;
    const { data } = await supabase
      .from('resolutions')
      .select('*, profiles:created_by(display_name)')
      .eq('meeting_id', meeting.id)
      .order('created_at', { ascending: false });
    setResolutions(data || []);
  }, [meeting]);

  const fetchVotes = useCallback(async (resolutionId) => {
    const { data } = await supabase
      .from('votes')
      .select('*, profiles:user_id(display_name, role)')
      .eq('resolution_id', resolutionId);
    setVotes(data || []);
    const myVote = data?.find((v) => v.user_id === userId);
    setUserVote(myVote?.vote || null);
  }, [userId]);

  useEffect(() => {
    if (meeting) fetchResolutions();
  }, [meeting, fetchResolutions]);

  useEffect(() => {
    if (activeResolution) fetchVotes(activeResolution.id);
  }, [activeResolution, fetchVotes]);

  useEffect(() => {
    if (roomError) {
      setError(roomError);
    }
  }, [roomError]);

  // Check media permissions on component mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        // Just check if we can access media devices - don't start streaming
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasVideo = devices.some(d => d.kind === 'videoinput');
        const hasAudio = devices.some(d => d.kind === 'audioinput');
        if (hasVideo || hasAudio) {
          setMediaPermissionGranted(true);
        }
      } catch (err) {
        console.log('Could not enumerate devices');
      }
    };
    checkPermissions();
  }, []);

  // Request media permissions BEFORE creating meeting
  const requestMediaPermissions = async () => {
    setLoading(true);
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach(track => track.stop()); // Stop immediately, just testing
      setMediaPermissionGranted(true);
      return true;
    } catch (videoErr) {
      console.warn('Video denied, trying audio only:', videoErr);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        stream.getTracks().forEach(track => track.stop());
        setMediaPermissionGranted(true);
        return true;
      } catch (audioErr) {
        setError('Se requiere acceso a camara o microfono para crear una sesion');
        setLoading(false);
        return false;
      }
    }
  };

  // Create meeting ONLY after permissions granted
  const handleCreateMeeting = async () => {
    setError('');

    // First: Check permissions
    const hasPermission = await requestMediaPermissions();
    if (!hasPermission) return;

    // Only create meeting if permissions were granted
    const code = generateCode();
    try {
      const { data, error: err } = await supabase
        .from('meetings')
        .insert({
          title: `Sesion - ${new Date().toLocaleDateString()}`,
          room_code: code,
          created_by: userId,
          status: 'pending',
        })
        .select()
        .single();
      if (err) throw err;
      setMeeting(data);
      setRoomCode(code);
      setView('waiting');
    } catch (err) {
      setError('Error al crear la sesion: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinMeeting = async () => {
    if (!roomCode.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase
        .from('meetings')
        .select('*, profiles:created_by(display_name)')
        .eq('room_code', roomCode.trim().toLowerCase())
        .maybeSingle();
      if (err) throw err;
      if (!data) throw new Error('Sala no encontrada');
      if (data.status === 'ended') throw new Error('Esta sesion ya finalizo');
      setMeeting(data);
      setView('waiting');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartMeeting = async () => {
    if (!meeting) return;
    setLoading(true);
    try {
      await supabase
        .from('meetings')
        .update({ status: 'active', started_at: new Date().toISOString() })
        .eq('id', meeting.id);
      setMeeting((m) => ({ ...m, status: 'active' }));
      setView('in-call');
    } catch (err) {
      setError('Error al iniciar la sesion: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCall = () => {
    setView('in-call');
  };

  const handleLeaveMeeting = useCallback(async () => {
    leaveRoom();
    if (meeting && canCreateMeetings) {
      await supabase
        .from('meetings')
        .update({ status: 'ended', ended_at: new Date().toISOString() })
        .eq('id', meeting.id);
    }
    setMeeting(null);
    setView('landing');
    setShowChat(false);
    setShowVoting(false);
    setError('');
  }, [leaveRoom, meeting, canCreateMeetings]);

  const createResolution = async () => {
    if (!newResolution.title.trim()) return;
    setLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('resolutions')
        .insert({
          meeting_id: meeting.id,
          title: newResolution.title,
          description: newResolution.description,
          created_by: userId,
          status: 'voting',
        })
        .select()
        .single();
      if (err) throw err;
      if (data) {
        setActiveResolution(data);
        fetchResolutions();
      }
    } catch (err) {
      setError('Error al crear resolucion: ' + err.message);
    } finally {
      setNewResolution({ title: '', description: '' });
      setVoteDialog(false);
      setLoading(false);
    }
  };

  const castVote = async (voteType) => {
    if (!activeResolution) return;
    const isTiebreaker = isDean && voteType !== 'abstain' && isTieVote() && !votes.some((v) => v.is_tiebreaker);
    if (isTiebreaker && !justification.trim()) {
      setError('El voto de desempate requiere justificacion');
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await supabase
        .from('votes')
        .insert({
          resolution_id: activeResolution.id,
          user_id: userId,
          vote: voteType,
          justification: isTiebreaker ? justification : null,
          is_tiebreaker: isTiebreaker,
        });
      if (err) throw err;
      setUserVote(voteType);
      fetchVotes(activeResolution.id);
    } catch (err) {
      setError('Error al votar: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const isTieVote = () => {
    const yes = votes.filter((v) => v.vote === 'yes').length;
    const no = votes.filter((v) => v.vote === 'no').length;
    return yes === no && (yes > 0 || no > 0);
  };

  const resolveResolution = async (resolutionId, status) => {
    setLoading(true);
    try {
      // Fetch all votes for this resolution to compute the tally
      const { data: allVotes } = await supabase
        .from('votes')
        .select('*')
        .eq('resolution_id', resolutionId);

      const votesApproved = (allVotes || []).filter((v) => v.vote === 'yes').length;
      const votesRejected = (allVotes || []).filter((v) => v.vote === 'no').length;
      const votesAbstained = (allVotes || []).filter((v) => v.vote === 'abstain').length;
      const tiebreakerVote = (allVotes || []).find((v) => v.is_tiebreaker);

      // Update resolution status
      await supabase
        .from('resolutions')
        .update({ status, resolved_at: new Date().toISOString() })
        .eq('id', resolutionId);

      // Insert the voting result (escrutinio)
      await supabase
        .from('voting_results')
        .insert({
          resolution_id: resolutionId,
          votes_approved: votesApproved,
          votes_rejected: votesRejected,
          votes_abstained: votesAbstained,
          final_decision: status,
          is_tie_breaker: Boolean(tiebreakerVote),
          decano_justification: tiebreakerVote?.justification || null,
        });

      fetchResolutions();
      setActiveResolution(null);
    } catch (err) {
      setError('Error al resolver: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(meeting?.room_code || roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Show loading while profile loads
  if (!profile) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  // Landing view
  if (view === 'landing') {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          Sesion Virtual
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
          Videoconferencia con WebRTC, chat en tiempo real y votaciones
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Create meeting - ONLY for Deans */}
          {canCreateMeetings && (
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 3, borderRadius: 2, height: '100%', border: '2px solid', borderColor: 'primary.main' }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <VideoCallIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      Crear Nueva Sesion
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Solo Decanos pueden crear sesiones
                    </Typography>
                  </Box>
                </Stack>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                  Como Decano, puedes crear sesiones e iniciar votaciones. Se verificara el acceso a camara y microfono primero.
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  startIcon={<AddIcon />}
                  onClick={handleCreateMeeting}
                  disabled={loading}
                >
                  {loading ? <CircularProgress size={24} /> : 'Nueva Sesion'}
                </Button>
              </Paper>
            </Grid>
          )}

          {/* Join meeting */}
          <Grid size={{ xs: 12, md: canCreateMeetings ? 6 : 12 }}>
            <Paper sx={{ p: 3, borderRadius: 2, height: '100%' }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                <Avatar sx={{ bgcolor: 'grey.300' }}>
                  <LoginIcon />
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Unirse a Sesion Existente
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Ingresa el codigo de sala proporcionado
                  </Typography>
                </Box>
              </Stack>
              <Divider sx={{ mb: 2 }} />
              <Stack direction="row" spacing={1}>
                <TextField
                  placeholder="abc-def-ghi"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  size="small"
                  fullWidth
                  sx={{ fontFamily: 'monospace' }}
                />
                <Button
                  variant="contained"
                  onClick={handleJoinMeeting}
                  disabled={loading || !roomCode.trim()}
                >
                  {loading ? <CircularProgress size={24} /> : 'Unirse'}
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>

        <Alert severity="info" sx={{ mt: 3, borderRadius: 2 }}>
          <Typography variant="body2">
            <strong>Tu rol:</strong> {profile.display_name} - {isDean ? 'Decano' : canCreateMeetings ? 'Docente' : 'Estudiante'}
            <br />
            {canCreateMeetings
              ? 'Puedes crear sesiones e iniciar votaciones.'
              : 'Solo puedes unirte a sesiones existentes.'}
          </Typography>
        </Alert>
      </Box>
    );
  }

  // Waiting room view
  if (view === 'waiting') {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Paper sx={{ p: 4, borderRadius: 2, maxWidth: 500, mx: 'auto' }}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', mx: 'auto', mb: 2 }}>
            <VideoCallIcon sx={{ fontSize: 32 }} />
          </Avatar>

          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {meeting?.status === 'active' ? 'Sesion Activa' : 'Sala de Espera'}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 2 }}>
            <Chip
              label={meeting?.room_code}
              sx={{ fontFamily: 'monospace', fontSize: '1rem' }}
            />
            <Tooltip title={copied ? 'Copiado!' : 'Copiar codigo'}>
              <IconButton size="small" onClick={copyRoomCode}>
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {meeting?.status === 'pending' && canCreateMeetings && (
            <>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                Comparte este codigo con los participantes, luego inicia la sesion.
              </Typography>
              <Button
                variant="contained"
                color="success"
                size="large"
                startIcon={<VideoCallIcon />}
                onClick={handleStartMeeting}
                disabled={loading}
                sx={{ mb: 2 }}
              >
                {loading ? <CircularProgress size={24} /> : 'Iniciar Sesion'}
              </Button>
            </>
          )}

          {meeting?.status === 'pending' && !canCreateMeetings && (
            <>
              <CircularProgress sx={{ mb: 2 }} />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                El Decano aun no ha iniciado la sesion. Espera un momento...
              </Typography>
              <Button variant="text" onClick={() => { setMeeting(null); setView('landing'); }} sx={{ mt: 2 }}>
                Volver
              </Button>
            </>
          )}

          {meeting?.status === 'active' && (
            <Button
              variant="contained"
              color="primary"
              size="large"
              startIcon={<VideoCallIcon />}
              onClick={handleJoinCall}
              sx={{ mb: 2 }}
            >
              Entrar a la Videollamada
            </Button>
          )}

          <Box sx={{ mt: 2 }}>
            <Button variant="text" color="error" onClick={() => { setMeeting(null); setView('landing'); }}>
              Volver
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  // In-call view
  if (view === 'in-call') {
    const totalParticipants = 1 + Object.keys(remoteStreams).length;

    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100vh - 64px)',
          bgcolor: 'grey.900',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {error && (
          <Alert
            severity="error"
            sx={{
              position: 'absolute',
              top: 60,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1000,
              borderRadius: 2,
            }}
            onClose={() => setError('')}
          >
            {error}
          </Alert>
        )}

        {/* Top bar */}
        <Box
          sx={{
            height: 48,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            bgcolor: 'grey.800',
            borderBottom: '1px solid',
            borderColor: 'grey.700',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <Chip
              icon={<VideoCallIcon sx={{ color: '#fff' }} />}
              label={meeting?.room_code}
              sx={{
                bgcolor: 'primary.main',
                color: '#fff',
                fontWeight: 600,
                fontFamily: 'monospace',
              }}
              size="small"
            />
            <Typography variant="caption" sx={{ color: 'grey.400' }}>
              {totalParticipants} participante{totalParticipants !== 1 ? 's' : ''}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant={showChat ? 'contained' : 'outlined'}
              onClick={() => { setShowChat((v) => !v); setShowVoting(false); if (showChat) setUnreadCount(0); }}
              sx={{ color: showChat ? '#fff' : 'grey.300', borderColor: 'grey.600' }}
            >
              Chat
            </Button>
            <Button
              size="small"
              variant={showVoting ? 'contained' : 'outlined'}
              startIcon={<HowToVoteIcon />}
              onClick={() => { setShowVoting((v) => !v); setShowChat(false); }}
              color="secondary"
              sx={{ color: showVoting ? '#fff' : 'grey.300', borderColor: 'grey.600' }}
            >
              Votaciones
            </Button>
            {isDean && (
              <Button
                size="small"
                variant="outlined"
                sx={{ color: 'grey.300', borderColor: 'grey.600' }}
                onClick={() => setVoteDialog(true)}
                startIcon={<AddIcon />}
              >
                Nueva Resolucion
              </Button>
            )}
          </Stack>
        </Box>

        {/* Main video area */}
        <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              position: 'relative',
              bgcolor: 'grey.900',
            }}
          >
            {isConnecting ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 2 }}>
                <CircularProgress sx={{ color: 'primary.main' }} />
                <Typography sx={{ color: 'grey.400' }}>
                  Conectando camara y microfono...
                </Typography>
              </Box>
            ) : (
              <VideoGrid
                localStream={localStream}
                localUserName={userName}
                isMuted={isMuted}
                isCameraOff={isCameraOff}
                isScreenSharing={isScreenSharing}
                remoteStreams={remoteStreams}
              />
            )}
          </Box>

          {/* Chat panel */}
          {showChat && (
            <Box
              sx={{
                width: 320,
                flexShrink: 0,
                borderLeft: '1px solid',
                borderColor: 'grey.700',
                bgcolor: 'grey.800',
              }}
            >
              <ChatPanel
                messages={messages}
                currentUserId={userId}
                onSendMessage={sendMessage}
                onClose={() => setShowChat(false)}
              />
            </Box>
          )}

          {/* Voting panel */}
          {showVoting && (
            <Box
              sx={{
                width: 320,
                flexShrink: 0,
                borderLeft: '1px solid',
                borderColor: 'grey.700',
                bgcolor: 'grey.800',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'grey.700' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'grey.200', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HowToVoteIcon fontSize="small" />
                  Panel de Votaciones
                </Typography>
              </Box>

              <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                <Typography variant="caption" sx={{ color: 'grey.400', mb: 2, display: 'block' }}>
                  Selecciona una resolucion para votar
                </Typography>
                <List disablePadding>
                  {resolutions.length === 0 ? (
                    <Typography variant="body2" sx={{ color: 'grey.500', textAlign: 'center', py: 4 }}>
                      No hay resoluciones activas
                    </Typography>
                  ) : (
                    resolutions.map((r) => (
                      <ListItem
                        key={r.id}
                        button
                        selected={activeResolution?.id === r.id}
                        onClick={() => { setActiveResolution(r); fetchVotes(r.id); }}
                        sx={{ borderRadius: 1.5, mb: 0.5, bgcolor: 'grey.700' }}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <GavelIcon fontSize="small" sx={{ color: r.status === 'approved' ? 'success.main' : r.status === 'rejected' ? 'error.main' : 'grey.400' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={r.title}
                          primaryTypographyProps={{ fontSize: '0.85rem', color: 'grey.200' }}
                          secondary={STATUS_LABELS[r.status] || r.status}
                          secondaryTypographyProps={{ color: 'grey.500' }}
                        />
                      </ListItem>
                    ))
                  )}
                </List>
              </Box>

              {activeResolution && (
                <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'grey.700', bgcolor: 'grey.750' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: 'grey.200' }}>
                    {activeResolution.title}
                  </Typography>
                  {activeResolution.description && (
                    <Typography variant="caption" sx={{ color: 'grey.400', display: 'block', mb: 2 }}>
                      {activeResolution.description}
                    </Typography>
                  )}

                  <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
                    <Chip icon={<CheckCircleIcon />} label={`Si: ${votes.filter((v) => v.vote === 'yes').length}`} color="success" size="small" />
                    <Chip icon={<CancelIcon />} label={`No: ${votes.filter((v) => v.vote === 'no').length}`} color="error" size="small" />
                    <Chip label={`Abst: ${votes.filter((v) => v.vote === 'abstain').length}`} size="small" sx={{ color: 'grey.400' }} />
                  </Stack>

                  {isTieVote() && isDean && (
                    <Alert severity="warning" sx={{ mb: 2, borderRadius: 2, bgcolor: 'warning.900', color: 'warning.100' }}>
                      <Typography variant="caption">
                        <strong>Voto de desempate disponible.</strong> Requiere justificacion.
                      </Typography>
                    </Alert>
                  )}

                  {userVote ? (
                    <Typography variant="body2" sx={{ color: 'success.main' }}>
                      Tu voto: <strong>{userVote.toUpperCase()}</strong>
                    </Typography>
                  ) : activeResolution.status === 'voting' ? (
                    <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 1 }}>
                      <Button size="small" variant="contained" color="success" onClick={() => castVote('yes')} disabled={loading}>Si</Button>
                      <Button size="small" variant="contained" color="error" onClick={() => castVote('no')} disabled={loading}>No</Button>
                      <Button size="small" variant="outlined" onClick={() => castVote('abstain')} disabled={loading} sx={{ color: 'grey.400', borderColor: 'grey.600' }}>Abstener</Button>
                      {isDean && isTieVote() && (
                        <TextField
                          size="small"
                          placeholder="Justificacion..."
                          value={justification}
                          onChange={(e) => setJustification(e.target.value)}
                          sx={{ flex: 1, minWidth: 150, '& .MuiOutlinedInput-root': { bgcolor: 'grey.700' } }}
                        />
                      )}
                    </Stack>
                  ) : null}

                  {isDean && activeResolution.status === 'voting' && votes.length > 0 && (
                    <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                      <Button size="small" variant="outlined" color="success" onClick={() => resolveResolution(activeResolution.id, 'approved')} disabled={loading}>Aprobar</Button>
                      <Button size="small" variant="outlined" color="error" onClick={() => resolveResolution(activeResolution.id, 'rejected')} disabled={loading}>Rechazar</Button>
                    </Stack>
                  )}
                </Box>
              )}
            </Box>
          )}
        </Box>

        {/* Controls bar */}
        <ControlsBar
          isMuted={isMuted}
          isCameraOff={isCameraOff}
          isScreenSharing={isScreenSharing}
          chatOpen={showChat}
          unreadCount={unreadCount}
          participantCount={totalParticipants}
          roomId={meeting?.room_code}
          onToggleMute={toggleMute}
          onToggleCamera={toggleCamera}
          onToggleScreenShare={toggleScreenShare}
          onToggleChat={() => { setShowChat((v) => !v); setShowVoting(false); if (showChat) setUnreadCount(0); }}
          onLeave={handleLeaveMeeting}
        />

        {/* New resolution dialog */}
        <Dialog open={voteDialog} onClose={() => setVoteDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Nueva Resolucion</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Titulo"
              fullWidth
              value={newResolution.title}
              onChange={(e) => setNewResolution({ ...newResolution, title: e.target.value })}
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Descripcion"
              fullWidth
              multiline
              rows={3}
              value={newResolution.description}
              onChange={(e) => setNewResolution({ ...newResolution, description: e.target.value })}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setVoteDialog(false)}>Cancelar</Button>
            <Button variant="contained" onClick={createResolution} disabled={loading}>
              {loading ? <CircularProgress size={24} /> : 'Crear y Votar'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    );
  }

  return null;
}
