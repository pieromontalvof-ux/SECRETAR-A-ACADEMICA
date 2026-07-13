import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Badge from '@mui/material/Badge';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import ChatIcon from '@mui/icons-material/Chat';
import PeopleIcon from '@mui/icons-material/People';
import CallEndIcon from '@mui/icons-material/CallEnd';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

function ControlButton({ icon, tooltip, onClick, active, variant = 'default', badge }) {
  const bgMap = {
    default: '#fff',
    active: 'rgba(230,81,0,0.15)',
    danger: '#D32F2F',
    warning: 'rgba(211,47,47,0.1)',
  };
  const colorMap = {
    default: '#757575',
    active: '#E65100',
    danger: '#ffffff',
    warning: '#D32F2F',
  };
  const borderMap = {
    default: '1px solid rgba(0,0,0,0.08)',
    active: '1px solid #E65100',
    danger: '1px solid #D32F2F',
    warning: '1px solid rgba(211,47,47,0.3)',
  };

  const computedVariant = active ? 'active' : variant;

  return (
    <Tooltip title={tooltip} placement="top">
      <Badge badgeContent={badge} color="error" invisible={!badge}>
        <IconButton
          onClick={onClick}
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            bgcolor: bgMap[computedVariant],
            color: colorMap[computedVariant],
            border: borderMap[computedVariant],
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            '&:hover': {
              bgcolor:
                computedVariant === 'danger'
                  ? '#B71C1C'
                  : computedVariant === 'active'
                    ? 'rgba(230,81,0,0.25)'
                    : 'rgba(0,0,0,0.04)',
              transform: 'translateY(-1px)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            },
          }}
        >
          {icon}
        </IconButton>
      </Badge>
    </Tooltip>
  );
}

export default function ControlsBar({
  isMuted,
  isCameraOff,
  isScreenSharing,
  chatOpen,
  unreadCount,
  participantCount,
  roomId,
  onToggleMute,
  onToggleCamera,
  onToggleScreenShare,
  onToggleChat,
  onLeave,
}) {
  const formatTime = () => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Box
      sx={{
        flexShrink: 0,
        height: 76,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 3,
        background: '#fff',
        borderTop: '1px solid rgba(0,0,0,0.08)',
        boxShadow: '0 -2px 8px rgba(0,0,0,0.04)',
      }}
    >
      {/* Left: room info */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 180 }}>
        <Box
          sx={{
            px: 1.5,
            py: 0.5,
            borderRadius: 1.5,
            bgcolor: 'rgba(230,81,0,0.1)',
            border: '1px solid rgba(230,81,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
          }}
        >
          <Box
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: '#2E7D32',
              boxShadow: '0 0 6px #2E7D32',
            }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
            {roomId}
          </Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <PeopleIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {participantCount}
          </Typography>
        </Stack>
      </Stack>

      {/* Center: controls */}
      <Stack direction="row" alignItems="center" spacing={1}>
        <ControlButton
          icon={isMuted ? <MicOffIcon /> : <MicIcon />}
          tooltip={isMuted ? 'Activar microfono' : 'Silenciar'}
          onClick={onToggleMute}
          variant={isMuted ? 'warning' : 'default'}
        />
        <ControlButton
          icon={isCameraOff ? <VideocamOffIcon /> : <VideocamIcon />}
          tooltip={isCameraOff ? 'Encender camara' : 'Apagar camara'}
          onClick={onToggleCamera}
          variant={isCameraOff ? 'warning' : 'default'}
        />
        <ControlButton
          icon={isScreenSharing ? <StopScreenShareIcon /> : <ScreenShareIcon />}
          tooltip={isScreenSharing ? 'Dejar de compartir' : 'Compartir pantalla'}
          onClick={onToggleScreenShare}
          active={isScreenSharing}
        />

        {/* End call */}
        <Box sx={{ mx: 0.5 }}>
          <Tooltip title="Salir de la sesion" placement="top">
            <IconButton
              onClick={onLeave}
              sx={{
                width: 52,
                height: 48,
                borderRadius: 2,
                bgcolor: '#D32F2F',
                color: '#fff',
                border: '1px solid #B71C1C',
                transition: 'all 0.15s ease',
                boxShadow: '0 2px 8px rgba(211,47,47,0.3)',
                '&:hover': {
                  bgcolor: '#B71C1C',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 4px 12px rgba(211,47,47,0.4)',
                },
              }}
            >
              <CallEndIcon />
            </IconButton>
          </Tooltip>
        </Box>

        <ControlButton
          icon={<ChatIcon />}
          tooltip={chatOpen ? 'Cerrar chat' : 'Abrir chat'}
          onClick={onToggleChat}
          active={chatOpen}
          badge={!chatOpen && unreadCount > 0 ? unreadCount : 0}
        />
      </Stack>

      {/* Right: time + info */}
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        sx={{ minWidth: 180, justifyContent: 'flex-end' }}
      >
        <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
          {formatTime()}
        </Typography>
        <Tooltip title="Info de sesion">
          <IconButton size="small" sx={{ color: 'text.secondary' }}>
            <InfoOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Box>
  );
}
