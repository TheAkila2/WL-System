import { useEffect, useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import {
  LayoutGrid,
  Trophy,
  Users,
  Dumbbell,
  CalendarRange,
  Scale,
  Activity,
  Settings as SettingsIcon,
  SlidersHorizontal,
  User,
  Palette,
  Radio,
  FolderOpen,
  Info,
  Mail,
} from 'lucide-react';
import { Sidebar, SidebarBrand, SidebarSection, SidebarItem, SidebarCollapsible, SidebarFooter } from './ui/Sidebar';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function Shell() {
  const { user } = useAuth();
  const [competition, setCompetition] = useState(null);

  useEffect(() => {
    api
      .get('/competitions/current')
      .then((res) => setCompetition(res.data.data))
      .catch(() => setCompetition(null));
  }, []);

  return (
    <div className="flex min-h-screen bg-neutral-100 dark:bg-[#1e1e24]">
      <Sidebar>
        <SidebarBrand>
          <img src="./logo-mark.png" alt="LiftSync" className="w-7 h-7 rounded-lg object-cover" />
          <span className="font-brand font-bold text-neutral-900 dark:text-white">LiftSync</span>
        </SidebarBrand>

        <SidebarSection>
          <SidebarItem to="/" icon={LayoutGrid}>Dashboard</SidebarItem>
        </SidebarSection>

        <SidebarSection label="Manage">
          <SidebarItem to="/competition" icon={Trophy}>Competition</SidebarItem>
          <SidebarItem to="/teams" icon={Users}>Teams</SidebarItem>
          <SidebarItem to="/athletes" icon={Dumbbell}>Athletes</SidebarItem>
        </SidebarSection>

        <SidebarSection label="Run Competition">
          <SidebarItem to="/sessions" icon={CalendarRange}>Sessions</SidebarItem>
          <SidebarItem to="/weigh-in" icon={Scale}>Weigh-In</SidebarItem>
          <SidebarItem to="/technical" icon={Activity}>Technical Panel</SidebarItem>
        </SidebarSection>

        <SidebarSection label="System">
          <SidebarCollapsible icon={SettingsIcon} label="Settings" basePath={['/settings', '/competition-settings']}>
            <SidebarItem to="/competition-settings" icon={SlidersHorizontal}>Competition Settings</SidebarItem>
            <SidebarItem to="/settings/account" icon={User}>Account</SidebarItem>
            <SidebarItem to="/settings/appearance" icon={Palette}>Appearance</SidebarItem>
            <SidebarItem to="/settings/website-sync" icon={Radio}>Website Sync</SidebarItem>
            <SidebarItem to="/settings/storage" icon={FolderOpen}>Local Storage</SidebarItem>
            <SidebarItem to="/settings/contact" icon={Mail}>Contact</SidebarItem>
            <SidebarItem to="/settings/about" icon={Info}>About</SidebarItem>
          </SidebarCollapsible>
        </SidebarSection>

        <SidebarFooter>
          <div className="py-2">
            <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500 mb-0.5">Active competition</div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">
              {competition?.name || 'None'}
            </div>
          </div>
          <Link
            to="/settings/account"
            className="flex items-center gap-2.5 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 px-1 -mx-1 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-accent/15 text-accent flex items-center justify-center font-semibold text-sm shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">{user?.name}</div>
              <div className="text-xs text-neutral-400 dark:text-neutral-500 capitalize">{user?.role}</div>
            </div>
          </Link>
        </SidebarFooter>
      </Sidebar>

      <main className="flex-1 min-w-0 p-8">
        <Outlet />
      </main>
    </div>
  );
}
