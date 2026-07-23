import { useState } from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
   import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import DashboardIcon from '@mui/icons-material/Dashboard';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import HistoryIcon from '@mui/icons-material/History';
import GavelIcon from '@mui/icons-material/Gavel';
import PersonIcon from '@mui/icons-material/Person';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import LogoutIcon from '@mui/icons-material/Logout';
import SchoolIcon from '@mui/icons-material/School';
import { useAuth } from '../contexts/AuthContext';

const DRAWER_WIDTH = 260;

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'agenda', label: 'Agenda General', icon: CalendarTodayIcon },
  { id: 'historial', label: 'Historial de Sesiones', icon: HistoryIcon },
  { id: 'resoluciones', label: 'Resoluciones', icon: GavelIcon, badge: 'En espera' },
  { id: 'perfil', label: 'Mi Perfil', icon: PersonIcon },
  { id: 'sesion', label: 'Sesion Virtual', icon: VideoCallIcon, highlight: true },
];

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

export default function AdminLayout({ view, onViewChange, children }) {
  const { profile, signOut } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(!isMobile);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleDrawerToggle = () => setDrawerOpen(!drawerOpen);
  const handleProfileClick = (e) => setAnchorEl(e.currentTarget);
  const handleProfileClose = () => setAnchorEl(null);

  const handleSignOut = async () => {
    handleProfileClose();
    await signOut();
  };

  const roleColor = ROLE_COLORS[profile?.role] || ROLE_COLORS.estudiante;

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box
        sx={{
          p: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(0,0,0,0.08)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 1.5,
              background: 'linear-gradient(135deg, #E65100 0%, #F57C00 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SchoolIcon sx={{ color: '#fff', fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Sistema Inst.
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
              Panel Administrativo
            </Typography>
          </Box>
        </Box>
        {isMobile && (
          <IconButton onClick={handleDrawerToggle} size="small">
            <ChevronLeftIcon />
          </IconButton>
        )}
      </Box>

      {/* Menu items */}
      <List sx={{ flex: 1, px: 1.5, py: 2 }}>
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isSelected = view === item.id;

          return (
            <ListItemButton
              key={item.id}
              selected={isSelected}
              onClick={() => {
                onViewChange(item.id);
                if (isMobile) setDrawerOpen(false);
              }}
              sx={{
                mb: 0.5,
                '&.Mui-selected': item.highlight
                  ? {
                      background: 'linear-gradient(135deg, #E65100 0%, #F57C00 100%)',
                      '& .MuiListItemIcon-root': { color: '#fff' },
                      '& .MuiListItemText-primary': { color: '#fff', fontWeight: 600 },
                      '& .MuiChip-root': { bgcolor: 'rgba(255,255,255,0.25)', color: '#fff' },
                    }
                  : {},
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Icon
                  fontSize="small"
                  sx={{
                    color: item.highlight && isSelected ? '#fff' : isSelected ? 'primary.main' : 'text.secondary',
                  }}
                />
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: '0.9rem' }}
              />
              {item.badge && (
                <Chip
                  label={item.badge}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    bgcolor: isSelected ? 'primary.main' : 'grey.100',
                    color: isSelected ? '#fff' : 'text.secondary',
                  }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>

      {/* User section */}
      <Box sx={{ p: 2, borderTop: '1px solid rgba(0,0,0,0.08)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar
            sx={{
              bgcolor: roleColor.bg,
              color: roleColor.color,
              width: 40,
              height: 40,
              fontWeight: 700,
            }}
          >
            {profile?.display_name?.charAt(0) || 'U'}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, lineHeight: 1.2 }} noWrap>
              {profile?.display_name || 'Usuario'}
            </Typography>
            <Chip
              label={ROLE_LABELS[profile?.role] || 'Usuario'}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.65rem',
                mt: 0.5,
                bgcolor: roleColor.bg,
                color: roleColor.color,
              }}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      {!isMobile ? (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              borderRight: '1px solid rgba(0,0,0,0.08)',
              bgcolor: '#fff',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        <Drawer
          variant="temporary"
          open={drawerOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              bgcolor: '#fff',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      {/* Main content */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          width: { xs: '100%', md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
        }}
      >
        {/* Top bar */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: '#fff',
            borderBottom: '1px solid rgba(0,0,0,0.08)',
          }}
        >
          <Toolbar>
            {isMobile && (
              <IconButton edge="start" onClick={handleDrawerToggle} sx={{ mr: 2 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" sx={{ flex: 1, color: 'text.primary', fontWeight: 600 }}>
              {MENU_ITEMS.find((m) => m.id === view)?.label || 'Dashboard'}
            </Typography>

            {/* Profile menu */}
            <Tooltip title={profile?.display_name || 'Usuario'}>
              <IconButton onClick={handleProfileClick}>
                <Avatar
                  sx={{
                    width: 36,
                    height: 36,
                    bgcolor: roleColor.bg,
                    color: roleColor.color,
                    fontWeight: 600,
                  }}
                >
                  {profile?.display_name?.charAt(0) || 'U'}
                </Avatar>
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleProfileClose}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
              <MenuItem onClick={() => { onViewChange('perfil'); handleProfileClose(); }}>
                <ListItemIcon>
                  <PersonIcon fontSize="small" />
                </ListItemIcon>
                Mi Perfil
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleSignOut}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                Cerrar Sesion
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        {/* Page content */}
        <Box component="main" sx={{ flex: 1, bgcolor: 'grey.50', overflow: 'auto' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
