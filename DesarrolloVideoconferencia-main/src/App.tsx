import { useState, useCallback } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import LoginPage from './pages/LoginPage';
import AdminLayout from './layouts/AdminLayout';
import DashboardPage from './pages/DashboardPage';
import AgendaPage from './pages/AgendaPage';
import HistorialPage from './pages/HistorialPage';
import ResolucionesPage from './pages/ResolucionesPage';
import PerfilPage from './pages/PerfilPage';
import SesionPage from './pages/SesionPage';

function MainApp() {
  const { user, loading } = useAuth();
  const [view, setView] = useState('dashboard');

  const handleNavigate = useCallback((id) => setView(id), []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (view) {
      case 'agenda':
        return <AgendaPage onNavigate={handleNavigate} />;
      case 'historial':
        return <HistorialPage />;
      case 'resoluciones':
        return <ResolucionesPage />;
      case 'perfil':
        return <PerfilPage />;
      case 'sesion':
        return <SesionPage />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <AdminLayout view={view} onViewChange={handleNavigate}>
      {renderPage()}
    </AdminLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
