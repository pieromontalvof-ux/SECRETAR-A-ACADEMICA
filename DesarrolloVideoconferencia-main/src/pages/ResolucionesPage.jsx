import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import { useAuth } from '../contexts/AuthContext';
import GavelIcon from '@mui/icons-material/Gavel';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';

export default function ResolucionesPage() {
  const { canCreateMeetings } = useAuth();
  const [resolutions] = useState([]);

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Resoluciones
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Votaciones y acuerdos institucionales
        </Typography>
      </Box>

      <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
        <Chip label="Todas" color="primary" />
        <Chip label="Aprobadas" variant="outlined" />
        <Chip label="Rechazadas" variant="outlined" />
        <Chip label="En espera" variant="outlined" icon={<HourglassEmptyIcon />} />
      </Stack>

      {resolutions.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 2 }}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: 'grey.200', mx: 'auto', mb: 2 }}>
            <GavelIcon sx={{ fontSize: 32, color: 'grey.500' }} />
          </Avatar>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Sin resoluciones
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            Las resoluciones se crean durante las sesiones virtuales cuando el Decano inicia una votacion.
          </Typography>
          <Box sx={{ p: 2, bgcolor: 'warning.50', borderRadius: 2, border: '1px solid', borderColor: 'warning.200' }}>
            <Typography variant="body2" sx={{ color: 'warning.dark' }}>
              <strong>Proximamente:</strong> Panel completo de votaciones en tiempo real con voto de calidad del Decano.
            </Typography>
          </Box>
        </Paper>
      ) : (
        <Stack spacing={2}>
          {resolutions.map((r) => (
            <Card key={r.id} sx={{ borderRadius: 2 }}>
              <CardContent>
                <Typography variant="subtitle1">{r.title}</Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
