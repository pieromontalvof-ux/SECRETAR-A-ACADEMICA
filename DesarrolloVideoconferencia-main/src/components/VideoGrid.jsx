import Box from '@mui/material/Box';
import VideoTile from './VideoTile';

function getGridLayout(count) {
  if (count === 1) return { cols: 1, rows: 1 };
  if (count === 2) return { cols: 2, rows: 1 };
  if (count <= 4) return { cols: 2, rows: 2 };
  if (count <= 6) return { cols: 3, rows: 2 };
  if (count <= 9) return { cols: 3, rows: 3 };
  return { cols: 4, rows: Math.ceil(count / 4) };
}

export default function VideoGrid({
  localStream,
  localUserName,
  isMuted,
  isCameraOff,
  isScreenSharing,
  remoteStreams,
}) {
  const remoteEntries = Object.entries(remoteStreams);
  const totalCount = 1 + remoteEntries.length;
  const { cols } = getGridLayout(totalCount);

  const isAlone = remoteEntries.length === 0;

  return (
    <Box
      sx={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: isAlone
          ? '1fr'
          : `repeat(${cols}, 1fr)`,
        gap: 1.5,
        p: 2,
        minHeight: 0,
        alignItems: 'stretch',
        '& > *': {
          minHeight: 0,
          aspectRatio: isAlone ? undefined : '16 / 9',
        },
      }}
    >
      {/* Local video — shown large when alone */}
      <Box
        sx={{
          borderRadius: 2,
          overflow: 'hidden',
          ...(isAlone && {
            maxWidth: 720,
            width: '100%',
            margin: '0 auto',
            aspectRatio: '16 / 9',
          }),
        }}
      >
        <VideoTile
          stream={localStream}
          userName={localUserName}
          isMuted={isMuted}
          isCameraOff={isCameraOff}
          isLocal
          isScreenSharing={isScreenSharing}
          isLarge={isAlone}
        />
      </Box>

      {remoteEntries.map(([peerId, { stream, userName }]) => (
        <Box key={peerId} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <VideoTile stream={stream} userName={userName} />
        </Box>
      ))}
    </Box>
  );
}
