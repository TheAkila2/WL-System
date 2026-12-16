import { useEffect, useState } from 'react';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import LicenseGate from './components/LicenseGate';
import Shell from './components/Shell';
import authService from './services/auth';

import LoginPage from './pages/LoginPage';
import SetupPage from './pages/SetupPage';
import Dashboard from './pages/Dashboard';
import Competitions from './pages/Competitions';
import Teams from './pages/Teams';
import Athletes from './pages/Athletes';
import Sessions from './pages/Sessions';
import WeighIn from './pages/WeighIn';
import TechnicalPanel from './pages/TechnicalPanel';
import CompetitionSettings from './pages/CompetitionSettings';
import AccountSettings from './pages/settings/AccountSettings';
import AppearanceSettings from './pages/settings/AppearanceSettings';
import WebsiteSyncSettings from './pages/settings/WebsiteSyncSettings';
import StorageSettings from './pages/settings/StorageSettings';
import ContactSettings from './pages/settings/ContactSettings';
import AboutSettings from './pages/settings/AboutSettings';

// Mirrors the backend's self-disabling /api/auth/bootstrap: once any user
// exists, /setup redirects away; until then, everything else redirects to it.
function useSetupStatus() {
  const [needsSetup, setNeedsSetup] = useState(null);

  useEffect(() => {
    authService
      .getSetupStatus()
      .then((data) => setNeedsSetup(data.needsSetup))
      .catch(() => setNeedsSetup(false));
  }, []);

  return needsSetup;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-neutral-200 dark:border-neutral-700 border-t-accent" />
    </div>
  );
}

function SetupRoute() {
  const needsSetup = useSetupStatus();
  if (needsSetup === null) return <LoadingScreen />;
  if (!needsSetup) return <Navigate to="/login" replace />;
  return <SetupPage />;
}

function LoginRoute() {
  const needsSetup = useSetupStatus();
  if (needsSetup === null) return <LoadingScreen />;
  if (needsSetup) return <Navigate to="/setup" replace />;
  return <LoginPage />;
}

const router = createBrowserRouter([
  { path: '/setup', element: <SetupRoute /> },
  { path: '/login', element: <LoginRoute /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Shell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'competition', element: <Competitions /> },
      { path: 'teams', element: <Teams /> },
      { path: 'athletes', element: <Athletes /> },
      { path: 'sessions', element: <Sessions /> },
      { path: 'weigh-in', element: <WeighIn /> },
      { path: 'technical', element: <TechnicalPanel /> },
      { path: 'competition-settings', element: <CompetitionSettings /> },
      { path: 'settings', element: <Navigate to="/settings/account" replace /> },
      { path: 'settings/account', element: <AccountSettings /> },
      { path: 'settings/appearance', element: <AppearanceSettings /> },
      { path: 'settings/website-sync', element: <WebsiteSyncSettings /> },
      { path: 'settings/storage', element: <StorageSettings /> },
      { path: 'settings/contact', element: <ContactSettings /> },
      { path: 'settings/about', element: <AboutSettings /> },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <LicenseGate>
        <AuthProvider>
          <Toaster position="top-right" />
          <RouterProvider router={router} />
        </AuthProvider>
      </LicenseGate>
    </ThemeProvider>
  );
}
