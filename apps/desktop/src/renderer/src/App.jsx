import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import LicenseGate from './components/LicenseGate';
import Shell from './components/Shell';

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
import AboutSettings from './pages/settings/AboutSettings';
import VenueDisplay from './pages/VenueDisplay';

// The local account is signed in automatically once LicenseGate's Google +
// activation-code check passes (see LicenseGate.jsx) - there's no separate
// setup/password flow to route to anymore.
const router = createBrowserRouter([
  { path: '/setup', element: <Navigate to="/" replace /> },
  { path: '/login', element: <Navigate to="/" replace /> },
  { path: '/venue-display/:view', element: <VenueDisplay /> },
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
      { path: 'settings/contact', element: <Navigate to="/settings/about" replace /> },
      { path: 'settings/about', element: <AboutSettings /> },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LicenseGate>
          <Toaster position="top-right" />
          <RouterProvider router={router} />
        </LicenseGate>
      </AuthProvider>
    </ThemeProvider>
  );
}
