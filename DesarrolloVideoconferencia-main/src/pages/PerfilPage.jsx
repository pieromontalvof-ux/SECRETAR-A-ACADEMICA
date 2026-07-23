import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';
import PhoneIcon from '@mui/icons-material/Phone';
import WorkIcon from '@mui/icons-material/Work';
import EditIcon from '@mui/icons-material/Edit';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

const ROLE_LABELS = {
  dean: 'Decano',
  docente: 'Docente',
  estudiante: 'Estudiante',
  secretary: 'Secretario/a',
  admin: 'Administrador',
};

const ROLE_COLORS = {
  dean: { bg: '#E65100', color: '#fff' },
  docente: { bg: '#F57C00', color: '#fff' },
  estudiante: { bg: '#FFB74D', color: '#212121' },
  secretary: { bg: '#1565C0', color: '#fff' },
  admin: { bg: '#4A148C', color: '#fff' },
};

export default function PerfilPage() {
  const { profile, user, refreshProfile } = useAuth();
  const [editDialog, setEditDialog] = useState(false);
  const [passwordDialog, setPasswordDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Wait for profile to load
  if (!profile) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  const roleColor = ROLE_COLORS[profile.role] || ROLE_COLORS.estudiante;

  const handleOpenEdit = () => {
    setDisplayName(profile.display_name || '');
    setPhone(profile.phone || '');
    setEditDialog(true);
  };

  const handleUpdateProfile = async () => {
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      await supabase
        .from('profiles')
        .update({
          display_name: displayName,
          phone: phone || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id);
      await refreshProfile();
      setEditDialog(false);
      setMessage({ type: 'success', text: 'Perfil actualizado exitosamente' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Error al actualizar perfil' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'La contrasena debe tener al menos 6 caracteres' });
      return;
    }
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setPasswordDialog(false);
      setNewPassword('');
      setMessage({ type: 'success', text: 'Contrasena actualizada exitosamente' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Error al cambiar contrasena' });
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    { label: 'Sesiones', value: 12 },
    { label: 'Votos', value: 45 },
    { label: 'Resoluciones', value: profile.role === 'dean' ? 8 : 0 },
  ];

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>
        Mi Perfil
      </Typography>

      {message.text && (
        <Alert severity={message.type} sx={{ mb: 3, borderRadius: 2 }} onClose={() => setMessage({ type: '', text: '' })}>
          {message.text}
        </Alert>
      )}

      {/* Profile card */}
      <Paper sx={{ p: 3, borderRadius: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" spacing={3}>
          <Avatar
            sx={{
              width: 100,
              height: 100,
              bgcolor: roleColor.bg,
              color: roleColor.color,
              fontSize: '2.5rem',
              fontWeight: 700,
            }}
          >
            {profile.display_name?.charAt(0) || 'U'}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              {profile.display_name || 'Usuario'}
            </Typography>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1 }}>
              <Chip
                label={ROLE_LABELS[profile.role] || 'Usuario'}
                sx={{ bgcolor: roleColor.bg, color: roleColor.color }}
              />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Rol institucional
              </Typography>
            </Stack>
          </Box>
          <Button variant="outlined" startIcon={<EditIcon />} onClick={handleOpenEdit}>
            Editar
          </Button>
        </Stack>
      </Paper>

      {/* Info sections */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, borderRadius: 2, height: '100%' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Informacion Personal
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>Nombres</Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  <Typography variant="body1">{profile.display_name || 'Sin especificar'}</Typography>
                </Stack>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>Correo electronico</Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <EmailIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  <Typography variant="body1">{user?.email || 'N/A'}</Typography>
                </Stack>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>Telefono</Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <PhoneIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  <Typography variant="body1">{profile.phone || 'Sin especificar'}</Typography>
                </Stack>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>Cargo</Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <WorkIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  <Typography variant="body1">{ROLE_LABELS[profile.role] || 'Sin cargo'}</Typography>
                </Stack>
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, borderRadius: 2, height: '100%' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Seguridad
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              Cambia tu contrasena de acceso al sistema.
            </Typography>
            <Button variant="outlined" startIcon={<LockIcon />} onClick={() => setPasswordDialog(true)}>
              Cambiar contrasena
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Stats */}
      <Paper sx={{ p: 3, borderRadius: 2, mt: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          Tu Actividad
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={2}>
          {stats.map((stat) => (
            <Grid size={{ xs: 4 }} key={stat.label}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                  {stat.value}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>{stat.label}</Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Edit dialog */}
      <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Editar Perfil</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Nombres completos"
            fullWidth
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            sx={{ mt: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            margin="dense"
            label="Telefono"
            fullWidth
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            sx={{ mt: 2 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PhoneIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleUpdateProfile} disabled={saving}>
            {saving ? <CircularProgress size={24} /> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Password dialog */}
      <Dialog open={passwordDialog} onClose={() => setPasswordDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Cambiar Contrasena</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Nueva contrasena"
            type={showPassword ? 'text' : 'password'}
            fullWidth
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            sx={{ mt: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleChangePassword} disabled={saving || newPassword.length < 6}>
            {saving ? <CircularProgress size={24} /> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
