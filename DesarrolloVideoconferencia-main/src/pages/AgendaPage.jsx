import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import LinearProgress from '@mui/material/LinearProgress';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AddIcon from '@mui/icons-material/Add';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import SessionDetailModal from '../components/SessionDetailModal';

export default function AgendaPage({ onNavigate }) {
  const { canCreateMeetings } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [agenda, setAgenda] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [editItem, setEditItem] = useState({ title: '', description: '', order_index: 0 });
  const [detailMeetingId, setDetailMeetingId] = useState(null);

  useEffect(() => {
    fetchMeetings();
  }, []);

  const fetchMeetings = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('meetings')
      .select('*, profiles:created_by(display_name, role)')
      .order('scheduled_at', { ascending: true });
    setMeetings(data || []);
    setLoading(false);
  };

  const selectMeeting = async (meeting) => {
    setSelectedMeeting(meeting);
    const { data } = await supabase
      .from('agenda_items')
      .select('*')
      .eq('meeting_id', meeting.id)
      .order('order_index', { ascending: true });
    setAgenda(data || []);
  };

  const createAgendaItem = async () => {
    if (!editItem.title.trim()) return;
    const nextIndex = agenda.length;
    await supabase.from('agenda_items').insert({
      meeting_id: selectedMeeting.id,
      title: editItem.title,
      description: editItem.description,
      order_index: nextIndex,
    });
    setEditDialog(false);
    setEditItem({ title: '', description: '', order_index: 0 });
    selectMeeting(selectedMeeting);
  };

  const deleteItem = async (id) => {
    await supabase.from('agenda_items').delete().eq('id', id);
    selectMeeting(selectedMeeting);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Agenda General
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Planifica y gestiona los puntos de reunion
          </Typography>
        </Box>
        {canCreateMeetings && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => onNavigate('sesion')}>
            Nueva Reunion
          </Button>
        )}
      </Stack>

      {loading && <LinearProgress sx={{ mb: 2 }} />}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '300px 1fr' }, gap: 3 }}>
        {/* Meetings list */}
        <Paper sx={{ p: 2, borderRadius: 2, height: 'fit-content' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
            Reuniones Programadas
          </Typography>
          <Divider sx={{ mb: 1 }} />
          <List disablePadding>
            {meetings.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary', py: 2, textAlign: 'center' }}>
                No hay reuniones programadas
              </Typography>
            ) : (
              meetings.map((meeting) => (
                <ListItem
                  key={meeting.id}
                  button
                  selected={selectedMeeting?.id === meeting.id}
                  onClick={() => selectMeeting(meeting)}
                  sx={{ borderRadius: 1.5, mb: 0.5 }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <CalendarTodayIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={meeting.title}
                    secondary={meeting.scheduled_at ? new Date(meeting.scheduled_at).toLocaleString() : 'Sin fecha'}
                    primaryTypographyProps={{ fontSize: '0.9rem' }}
                  />
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <Tooltip title="Ver detalle">
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailMeetingId(meeting.id);
                        }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Chip
                      label={meeting.status === 'active' ? 'Activa' : meeting.status === 'ended' ? 'Finalizada' : 'Pendiente'}
                      size="small"
                      color={meeting.status === 'active' ? 'success' : 'default'}
                    />
                  </Stack>
                </ListItem>
              ))
            )}
          </List>
        </Paper>

        {/* Agenda items */}
        <Paper sx={{ p: 2, borderRadius: 2 }}>
          {selectedMeeting ? (
            <>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Agenda: {selectedMeeting.title}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Creado por {selectedMeeting.profiles?.display_name}
                  </Typography>
                </Box>
                {canCreateMeetings && selectedMeeting.status !== 'ended' && (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => setEditDialog(true)}
                  >
                    Agregar punto
                  </Button>
                )}
              </Stack>
              <Divider sx={{ mb: 2 }} />
              <List>
                {agenda.length === 0 ? (
                  <Typography variant="body2" sx={{ color: 'text.secondary', py: 4, textAlign: 'center' }}>
                    No hay puntos de agenda para esta reunion
                  </Typography>
                ) : (
                  agenda.map((item, idx) => (
                    <ListItem
                      key={item.id}
                      sx={{
                        borderRadius: 1.5,
                        mb: 1,
                        bgcolor: 'grey.50',
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem', bgcolor: 'primary.main' }}>
                          {idx + 1}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={item.title}
                        secondary={item.description}
                        primaryTypographyProps={{ fontWeight: 500 }}
                      />
                      <ListItemSecondaryAction>
                        <Chip
                          label={item.status === 'discussing' ? 'En discusion' : item.status === 'resolved' ? 'Resuelto' : 'Pendiente'}
                          size="small"
                          color={item.status === 'resolved' ? 'success' : item.status === 'discussing' ? 'warning' : 'default'}
                        />
                        {canCreateMeetings && selectedMeeting.status !== 'ended' && (
                          <IconButton size="small" onClick={() => deleteItem(item.id)} sx={{ ml: 1 }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        )}
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))
                )}
              </List>
              {selectedMeeting.status === 'active' && (
                <Button
                  variant="contained"
                  startIcon={<VideoCallIcon />}
                  onClick={() => onNavigate('sesion')}
                  sx={{ mt: 2 }}
                >
                  Unirse a la Sesion
                </Button>
              )}
            </>
          ) : (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CalendarTodayIcon sx={{ fontSize: 48, color: 'grey.300', mb: 2 }} />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Selecciona una reunion para ver su agenda
              </Typography>
            </Box>
          )}
        </Paper>
      </Box>

      {/* Edit dialog */}
      <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Agregar punto de agenda</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Titulo del punto"
            fullWidth
            value={editItem.title}
            onChange={(e) => setEditItem({ ...editItem, title: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Descripcion (opcional)"
            fullWidth
            multiline
            rows={3}
            value={editItem.description}
            onChange={(e) => setEditItem({ ...editItem, description: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={createAgendaItem}>Guardar</Button>
        </DialogActions>
      </Dialog>

      <SessionDetailModal
        open={Boolean(detailMeetingId)}
        meetingId={detailMeetingId}
        onClose={() => setDetailMeetingId(null)}
      />
    </Box>
  );
}
