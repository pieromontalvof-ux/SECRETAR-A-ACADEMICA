import { useState, useRef, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import ChatIcon from '@mui/icons-material/Chat';

const AVATAR_COLORS = [
  '#6264A7', '#3D9970', '#C4314B', '#F8D448', '#2196F3',
  '#9C27B0', '#FF9800', '#00BCD4', '#E91E63', '#795548',
];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function getInitials(name) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function groupMessages(messages) {
  const groups = [];
  messages.forEach((msg) => {
    const last = groups[groups.length - 1];
    if (last && last.userId === msg.userId) {
      last.messages.push(msg);
    } else {
      groups.push({ userId: msg.userId, userName: msg.userName, messages: [msg] });
    }
  });
  return groups;
}

export default function ChatPanel({ messages, currentUserId, onSendMessage, onClose }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSendMessage(input);
    setInput('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const groups = groupMessages(messages);

  return (
    <Box
      sx={{
        width: 320,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(14, 20, 40, 0.98)',
        borderLeft: '1px solid rgba(255,255,255,0.07)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: 2.5,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          flexShrink: 0,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <ChatIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ color: 'text.primary' }}>
            Meeting Chat
          </Typography>
          {messages.length > 0 && (
            <Box
              sx={{
                px: 0.75,
                py: 0.15,
                borderRadius: 1,
                bgcolor: 'rgba(98,100,167,0.2)',
                lineHeight: 1,
              }}
            >
              <Typography variant="caption" sx={{ color: 'primary.light', fontSize: '0.65rem' }}>
                {messages.length}
              </Typography>
            </Box>
          )}
        </Stack>
        <Tooltip title="Close chat">
          <IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Messages */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 2,
          py: 1.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5,
        }}
      >
        {groups.length === 0 && (
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 6,
              gap: 1.5,
              opacity: 0.5,
            }}
          >
            <ChatIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
            <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
              No messages yet.
              <br />
              Start the conversation!
            </Typography>
          </Box>
        )}

        {groups.map((group, gi) => {
          const isMe = group.userId === currentUserId;
          return (
            <Box key={gi} sx={{ mb: 1.5 }}>
              {!isMe && (
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.75 }}>
                  <Avatar
                    sx={{
                      width: 22,
                      height: 22,
                      fontSize: '0.6rem',
                      fontWeight: 700,
                      bgcolor: getAvatarColor(group.userName),
                    }}
                  >
                    {getInitials(group.userName)}
                  </Avatar>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                    {group.userName}
                  </Typography>
                </Stack>
              )}
              <Stack direction="column" alignItems={isMe ? 'flex-end' : 'flex-start'} spacing={0.4}>
                {group.messages.map((msg, mi) => (
                  <Tooltip
                    key={msg.id}
                    title={formatTime(msg.createdAt)}
                    placement={isMe ? 'left' : 'right'}
                  >
                    <Box
                      sx={{
                        maxWidth: '82%',
                        px: 1.5,
                        py: 0.85,
                        borderRadius: isMe
                          ? mi === 0 ? '16px 16px 4px 16px' : '16px 4px 4px 16px'
                          : mi === 0 ? '4px 16px 16px 16px' : '4px 16px 16px 4px',
                        bgcolor: isMe ? 'rgba(98,100,167,0.35)' : 'rgba(255,255,255,0.07)',
                        border: isMe
                          ? '1px solid rgba(98,100,167,0.4)'
                          : '1px solid rgba(255,255,255,0.07)',
                        cursor: 'default',
                        transition: 'background 0.15s',
                        '&:hover': {
                          bgcolor: isMe ? 'rgba(98,100,167,0.45)' : 'rgba(255,255,255,0.1)',
                        },
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          color: isMe ? '#D0D1EE' : 'text.primary',
                          lineHeight: 1.5,
                          wordBreak: 'break-word',
                          fontSize: '0.85rem',
                        }}
                      >
                        {msg.text}
                      </Typography>
                    </Box>
                  </Tooltip>
                ))}
              </Stack>
            </Box>
          );
        })}
        <div ref={bottomRef} />
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.07)' }} />

      {/* Input */}
      <Box sx={{ p: 1.5, flexShrink: 0 }}>
        <Stack direction="row" alignItems="flex-end" spacing={1}>
          <TextField
            inputRef={inputRef}
            fullWidth
            multiline
            maxRows={4}
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            size="small"
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'rgba(255,255,255,0.05)',
                borderRadius: 2,
                fontSize: '0.875rem',
              },
            }}
          />
          <IconButton
            onClick={handleSend}
            disabled={!input.trim()}
            sx={{
              width: 38,
              height: 38,
              flexShrink: 0,
              borderRadius: 2,
              bgcolor: input.trim() ? 'primary.main' : 'rgba(255,255,255,0.05)',
              color: input.trim() ? '#fff' : 'text.secondary',
              transition: 'all 0.15s ease',
              '&:hover': {
                bgcolor: input.trim() ? 'primary.light' : 'rgba(255,255,255,0.08)',
              },
              '&.Mui-disabled': {
                bgcolor: 'rgba(255,255,255,0.04)',
                color: 'rgba(255,255,255,0.2)',
              },
            }}
          >
            <SendIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Stack>
        <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block', opacity: 0.6 }}>
          Enter to send · Shift+Enter for new line
        </Typography>
      </Box>
    </Box>
  );
}
