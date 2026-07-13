import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const AVATAR_COLORS = [
  '#6264A7', '#3D9970', '#C4314B', '#F8D448', '#2196F3',
  '#9C27B0', '#FF9800', '#00BCD4', '#E91E63', '#795548',
];

function getAvatarColor(name) {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export default function VideoTile({
  stream,
  userName = 'Usuario',
  isMuted = false,
  isCameraOff = false,
  isLocal = false,
  isScreenSharing = false,
  isLarge = false,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    // Guard: Only set srcObject if video element and stream exist
    if (videoRef.current && stream) {
      try {
        videoRef.current.srcObject = stream;
      } catch (err) {
        console.error('Error setting video srcObject:', err);
      }
    }
  }, [stream]);

  const hasVideo = stream &&
    stream.getVideoTracks &&
    stream.getVideoTracks().length > 0 &&
    stream.getVideoTracks()[0].readyState === 'live' &&
    stream.getVideoTracks()[0].enabled &&
    !isCameraOff;

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: 2,
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0f1729 0%, #1a1f3a 100%)',
        border: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {/* Video element */}
      <Box
        component="video"
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: isLocal && !isScreenSharing ? 'scaleX(-1)' : 'none',
          display: hasVideo ? 'block' : 'none',
        }}
      />

      {/* Avatar when no video */}
      {!hasVideo && (
        <Avatar
          sx={{
            width: isLarge ? 96 : 56,
            height: isLarge ? 96 : 56,
            fontSize: isLarge ? '2.2rem' : '1.3rem',
            fontWeight: 700,
            background: `linear-gradient(135deg, ${getAvatarColor(userName)} 0%, ${getAvatarColor(userName)}AA 100%)`,
            boxShadow: `0 0 32px ${getAvatarColor(userName)}44`,
            border: `2px solid ${getAvatarColor(userName)}66`,
          }}
        >
          {getInitials(userName)}
        </Avatar>
      )}

      {/* Bottom gradient overlay */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '60%',
          background: 'linear-gradient(transparent, rgba(0,0,0,0.75))',
          pointerEvents: 'none',
        }}
      />

      {/* Name tag */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 10,
          left: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
        }}
      >
        {isMuted && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 22,
              height: 22,
              borderRadius: '50%',
              bgcolor: 'error.main',
            }}
          >
            <MicOffIcon sx={{ fontSize: 13, color: '#fff' }} />
          </Box>
        )}
        <Typography
          variant="caption"
          sx={{
            color: '#fff',
            fontWeight: 500,
            fontSize: '0.75rem',
            textShadow: '0 1px 4px rgba(0,0,0,0.8)',
          }}
        >
          {isLocal ? `${userName} (Tu)` : userName}
        </Typography>
      </Box>

      {/* Top-right indicators */}
      <Box
        sx={{
          position: 'absolute',
          top: 10,
          right: 10,
          display: 'flex',
          gap: 0.75,
        }}
      >
        {isScreenSharing && (
          <Tooltip title="Screen sharing">
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                px: 1,
                py: 0.5,
                borderRadius: 1,
                bgcolor: 'rgba(61,153,112,0.85)',
                backdropFilter: 'blur(4px)',
              }}
            >
              <ScreenShareIcon sx={{ fontSize: 14, color: '#fff' }} />
              <Typography variant="caption" sx={{ color: '#fff', fontSize: '0.65rem' }}>
                Sharing
              </Typography>
            </Box>
          </Tooltip>
        )}
        {isCameraOff && !isScreenSharing && (
          <Tooltip title="Camera off">
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 26,
                height: 26,
                borderRadius: '50%',
                bgcolor: 'rgba(0,0,0,0.5)',
                backdropFilter: 'blur(4px)',
              }}
            >
              <VideocamOffIcon sx={{ fontSize: 14, color: 'rgba(255,255,255,0.7)' }} />
            </Box>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
}
