import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import RefreshIcon from '@mui/icons-material/Refresh';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import GroupsIcon from '@mui/icons-material/Groups';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import GavelIcon from '@mui/icons-material/Gavel';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

function StatCard({ title, value, subtitle, icon: Icon, color, chip }) {
  return (
    <Card sx={{ height: '100%', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <CardContent>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
              {title}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                {subtitle}
              </Typography>
            )}
            {chip && <Chip {...chip} size="small" sx={{ mt: 1 }} />}
          </Box>
          <Avatar
            sx={{
              bgcolor: `${color}15`,
              color: color,
              width: 48,
              height: 48,
            }}
          >
            <Icon />
          </Avatar>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage({ onNavigate }) {
  const { profile, canCreateMeetings } = useAuth();
  const [stats, setStats] = useState({ meetings: 0, active: 0, participants: 0, pending: 0 });
  const [upcoming, setUpcoming] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [meetingsRes, upcomingRes, recentRes] = await Promise.all([
        supabase.from('meetings').select('id, status'),
        supabase.from('meetings').select('id, title, scheduled_at, status, room_code, profiles:created_by(display_name)').in('status', ['pending', 'active']).order('scheduled_at', { ascending: true }).limit(5),
        supabase.from('meetings').select('id, title, started_at, ended_at, status').eq('status', 'ended').order('ended_at', { ascending: false }).limit(3),
      ]);

      const meetings = meetingsRes.data || [];
      const active = meetings.filter((m) => m.status === 'active').length;
      const pending = meetings.filter((m) => m.status === 'pending').length;

      setStats({
        meetings: meetings.length,
        active,
        participants: active * 5,
        pending,
      });
      setUpcoming(upcomingRes.data || []);
      setRecent(recentRes.data || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <Box sx={{ p: 3 }}>
      {/* Welcome header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Bienvenido, {profile?.display_name || 'Usuario'}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Aqui tienes un resumen de tu actividad institucional
        </Typography>
      </Box>

      {loading && <LinearProgress sx={{ mb: 2 }} />}

      {/* Stats grid */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Reuniones Totales"
            value={stats.meetings}
            subtitle="En el sistema"
            icon={CalendarTodayIcon}
            color="#E65100"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Sesiones Activas"
            value={stats.active}
            subtitle="En curso ahora"
            icon={VideoCallIcon}
            color="#2E7D32"
            chip={{ label: 'En vivo', color: 'success' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Participantes"
            value={stats.participants}
            subtitle="Estimados"
            icon={GroupsIcon}
            color="#1565C0"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Pendientes"
            value={stats.pending}
            subtitle="Por iniciar"
            icon={AccessTimeIcon}
            color="#F57C00"
          />
        </Grid>
      </Grid>

      {/* Quick actions for deans */}
      {canCreateMeetings && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 2, background: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%)', border: '1px solid #FFCC80' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Acciones Rapidas - {profile?.role === 'admin' ? 'Administrador' : profile?.role === 'secretary' ? 'Secretario/a' : 'Decano'}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Crea una nueva sesion o accede a la sala virtual
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5}>
              <Button variant="contained" startIcon={<VideoCallIcon />} onClick={() => onNavigate('sesion')}>
                Nueva Sesion
              </Button>
            </Stack>
          </Stack>
        </Paper>
      )}

      <Grid container spacing={3}>
        {/* Upcoming meetings */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2, borderRadius: 2, height: '100%' }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Proximas Sesiones
              </Typography>
              <IconButton size="small" onClick={fetchData}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Stack>
            <Divider sx={{ mb: 2 }} />
            {upcoming.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <CalendarTodayIcon sx={{ fontSize: 48, color: 'grey.300', mb: 1 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  No hay sesiones programadas
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {upcoming.map((meeting) => (
                  <Stack
                    key={meeting.id}
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: meeting.status === 'active' ? 'success.50' : 'grey.50',
                    }}
                  >
                    <Avatar sx={{ bgcolor: meeting.status === 'active' ? 'success.main' : 'grey.300', width: 36, height: 36 }}>
                      <VideoCallIcon sx={{ fontSize: 20 }} />
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                        {meeting.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {meeting.scheduled_at
                          ? new Date(meeting.scheduled_at).toLocaleString()
                          : 'Sin fecha'}
                      </Typography>
                    </Box>
                    <Chip
                      label={meeting.status === 'active' ? 'En vivo' : 'Pendiente'}
                      size="small"
                      color={meeting.status === 'active' ? 'success' : 'default'}
                    />
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* Recent ended meetings */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2, borderRadius: 2, height: '100%' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Historial Reciente
            </Typography>
            <Divider sx={{ mb: 2 }} />
            {recent.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <AccessTimeIcon sx={{ fontSize: 48, color: 'grey.300', mb: 1 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  No hay sesiones finalizadas
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {recent.map((meeting) => (
                  <Stack
                    key={meeting.id}
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: 'grey.50',
                    }}
                  >
                    <Avatar sx={{ bgcolor: 'grey.400', width: 36, height: 36 }}>
                      <CheckCircleOutlineIcon sx={{ fontSize: 20 }} />
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                        {meeting.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {meeting.ended_at
                          ? new Date(meeting.ended_at).toLocaleString()
                          : 'Finalizada'}
                      </Typography>
                    </Box>
                    <Chip label="Finalizada" size="small" />
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
