import { useState, useEffect, useCallback } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import Avatar from '@mui/material/Avatar';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import CloseIcon from '@mui/icons-material/Close';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PersonIcon from '@mui/icons-material/Person';
import GroupsIcon from '@mui/icons-material/Groups';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import GavelIcon from '@mui/icons-material/Gavel';
import ThumbsUpDownIcon from '@mui/icons-material/ThumbsUpDown';
import { supabase } from '../lib/supabase';

const STATUS_LABELS = {
  pending: 'Pendiente',
  active: 'Activa',
  ended: 'Finalizada',
  voting: 'En votacion',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  standby: 'En espera',
};

const STATUS_COLORS = {
  approved: 'success',
  rejected: 'error',
  voting: 'warning',
  pending: 'default',
  standby: 'default',
  active: 'success',
  ended: 'default',
};

function formatDuration(start, end) {
  if (!start || !end) return '-';
  const ms = new Date(end) - new Date(start);
  const mins = Math.floor(ms / 60000);
  const hrs = Math.floor(mins / 60);
  const remainMins = mins % 60;
  return hrs > 0 ? `${hrs}h ${remainMins}m` : `${remainMins} min`;
}

function VoteChip({ label, count, icon, color }) {
  return (
    <Chip
      icon={icon}
      label={`${label}: ${count}`}
      color={color}
      size="small"
      sx={{ fontWeight: 600 }}
    />
  );
}

function ResolutionResultCard({ resolution, result, votes }) {
  const isApproved = result?.final_decision === 'approved';
  const isTieBreaker = result?.is_tie_breaker;

  const approved = result?.votes_approved ?? votes.filter((v) => v.vote === 'yes').length;
  const rejected = result?.votes_rejected ?? votes.filter((v) => v.vote === 'no').length;
  const abstained = result?.votes_abstained ?? votes.filter((v) => v.vote === 'abstain').length;

  return (
    <Card
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: isApproved ? 'success.light' : 'error.light',
        overflow: 'hidden',
      }}
    >
      <CardContent sx={{ p: 0 }}>
        {/* Header with title and final decision badge */}
        <Box
          sx={{
            p: 2,
            bgcolor: isApproved ? 'success.50' : 'error.50',
            borderBottom: '1px solid',
            borderColor: isApproved ? 'success.light' : 'error.light',
          }}
        >
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {resolution.title}
              </Typography>
              {resolution.description && (
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  {resolution.description}
                </Typography>
              )}
            </Box>
            {result ? (
              <Chip
                label={isApproved ? 'APROBADO' : 'RECHAZADO'}
                color={isApproved ? 'success' : 'error'}
                size="medium"
                sx={{ fontWeight: 700, flexShrink: 0 }}
              />
            ) : (
              <Chip
                label={STATUS_LABELS[resolution.status] || resolution.status}
                color={STATUS_COLORS[resolution.status] || 'default'}
                size="medium"
                sx={{ fontWeight: 600, flexShrink: 0 }}
              />
            )}
          </Stack>
        </Box>

        {/* Vote counts */}
        <Box sx={{ p: 2 }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            <VoteChip
              label="A favor"
              count={approved}
              color="success"
              icon={<CheckCircleIcon sx={{ fontSize: 18 }} />}
            />
            <VoteChip
              label="En contra"
              count={rejected}
              color="error"
              icon={<CancelIcon sx={{ fontSize: 18 }} />}
            />
            <VoteChip
              label="Abstencion"
              count={abstained}
              color="default"
              icon={<ThumbsUpDownIcon sx={{ fontSize: 18 }} />}
            />
          </Stack>

          {/* Individual vote breakdown by role */}
          {votes.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: 1 }}>
                DESGLOSE DE VOTOS
              </Typography>
              <Stack spacing={0.5}>
                {votes.map((v) => (
                  <Stack key={v.id} direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: 'grey.300' }}>
                        {v.profiles?.display_name?.charAt(0) || '?'}
                      </Avatar>
                      <Typography variant="body2">
                        {v.profiles?.display_name || 'Usuario'}
                      </Typography>
                      <Chip
                        label={v.profiles?.role === 'dean' ? 'Decano' : v.profiles?.role === 'docente' ? 'Docente' : 'Estudiante'}
                        size="small"
                        sx={{ height: 18, fontSize: '0.6rem' }}
                      />
                    </Stack>
                    <Chip
                      label={v.vote === 'yes' ? 'A favor' : v.vote === 'no' ? 'En contra' : 'Abstencion'}
                      size="small"
                      color={v.vote === 'yes' ? 'success' : v.vote === 'no' ? 'error' : 'default'}
                      sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600 }}
                    />
                  </Stack>
                ))}
              </Stack>
            </Box>
          )}

          {/* Tie breaker section */}
          {isTieBreaker && (
            <Alert
              severity="warning"
              icon={<GavelIcon />}
              sx={{
                mt: 2,
                borderRadius: 2,
                bgcolor: 'warning.50',
                border: '1px solid',
                borderColor: 'warning.main',
                '& .MuiAlert-icon': { color: 'warning.main' },
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'warning.dark', mb: 0.5 }}>
                Decision final tomada por el Decano debido a empate
              </Typography>
              {result?.decano_justification && (
                <Typography variant="body2" sx={{ color: 'warning.dark' }}>
                  {result.decano_justification}
                </Typography>
              )}
            </Alert>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

export default function SessionDetailModal({ open, meetingId, onClose }) {
  const [meeting, setMeeting] = useState(null);
  const [resolutions, setResolutions] = useState([]);
  const [results, setResults] = useState([]);
  const [votesByResolution, setVotesByResolution] = useState({});
  const [participants, setParticipants] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchDetail = useCallback(async () => {
    if (!meetingId) return;
    setLoading(true);
    try {
      // Step 1: fetch meeting and resolutions + participant count in parallel
      const [meetingRes, resolutionsRes, participantsRes] = await Promise.all([
        supabase
          .from('meetings')
          .select('*, profiles:created_by(display_name, role)')
          .eq('id', meetingId)
          .maybeSingle(),
        supabase
          .from('resolutions')
          .select('*')
          .eq('meeting_id', meetingId)
          .order('created_at', { ascending: true }),
        supabase
          .from('meeting_participants')
          .select('id', { count: 'exact', head: true })
          .eq('meeting_id', meetingId),
      ]);

      setMeeting(meetingRes.data);
      setResolutions(resolutionsRes.data || []);
      setParticipants(participantsRes.count || 0);

      // Step 2: fetch votes and results only when we know the resolution IDs
      const resIds = (resolutionsRes.data || []).map((r) => r.id);
      if (resIds.length > 0) {
        const [resultsRes, votesRes] = await Promise.all([
          supabase.from('voting_results').select('*').in('resolution_id', resIds),
          supabase.from('votes').select('*, profiles:user_id(display_name, role)').in('resolution_id', resIds),
        ]);
        setResults(resultsRes.data || []);
        const grouped = {};
        (votesRes.data || []).forEach((v) => {
          if (!grouped[v.resolution_id]) grouped[v.resolution_id] = [];
          grouped[v.resolution_id].push(v);
        });
        setVotesByResolution(grouped);
      } else {
        setResults([]);
        setVotesByResolution({});
      }
    } catch (err) {
      console.error('Error fetching session detail:', err);
    } finally {
      setLoading(false);
    }
  }, [meetingId]);

  useEffect(() => {
    if (open && meetingId) {
      fetchDetail();
    }
  }, [open, meetingId, fetchDetail]);

  const resultsMap = {};
  results.forEach((r) => { resultsMap[r.resolution_id] = r; });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: { sx: { borderRadius: 3, maxHeight: '90vh' } },
      }}
    >
      <DialogTitle sx={{ pr: 6 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <HowToVoteIcon color="primary" />
          <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
            Detalle de Sesion
          </Typography>
        </Stack>
        {onClose && (
          <IconButton
            onClick={onClose}
            sx={{ position: 'absolute', right: 8, top: 8, color: 'grey.500' }}
          >
            <CloseIcon />
          </IconButton>
        )}
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : !meeting ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No se encontro la sesion
            </Typography>
          </Box>
        ) : (
          <Stack spacing={3}>
            {/* General meeting info */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                {meeting.title}
              </Typography>
              {meeting.description && (
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                  {meeting.description}
                </Typography>
              )}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <CalendarTodayIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        Fecha
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {meeting.scheduled_at
                          ? new Date(meeting.scheduled_at).toLocaleDateString()
                          : meeting.ended_at
                            ? new Date(meeting.ended_at).toLocaleDateString()
                            : '-'}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <AccessTimeIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        Duracion
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatDuration(meeting.started_at, meeting.ended_at)}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        Organizador
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {meeting.profiles?.display_name || 'N/A'}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <GroupsIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        Participantes
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {participants}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
              </Grid>
              <Box sx={{ mt: 1.5 }}>
                <Chip
                  label={STATUS_LABELS[meeting.status] || meeting.status}
                  color={STATUS_COLORS[meeting.status] || 'default'}
                  size="small"
                />
              </Box>
            </Box>

            <Divider />

            {/* Resolutions with voting results */}
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <GavelIcon fontSize="small" color="primary" />
                Puntos de Agenda y Resultados de Votacion
              </Typography>

              {resolutions.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <HowToVoteIcon sx={{ fontSize: 48, color: 'grey.300', mb: 1 }} />
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    No hay resoluciones registradas para esta sesion
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={2}>
                  {resolutions.map((resolution) => (
                    <ResolutionResultCard
                      key={resolution.id}
                      resolution={resolution}
                      result={resultsMap[resolution.id]}
                      votes={votesByResolution[resolution.id] || []}
                    />
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
