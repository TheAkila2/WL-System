import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Activity, Users, Trophy, CalendarRange, ArrowRight, Zap, Scale } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, StatCard } from '../components/ui/Card';

const QUICK_ACTIONS = [
  { to: '/competition', icon: Trophy, title: 'Competition', sub: 'Edit event details' },
  { to: '/athletes', icon: Users, title: 'Register Athlete', sub: 'Add participant' },
  { to: '/sessions', icon: CalendarRange, title: 'Create Session', sub: 'Schedule event' },
  { to: '/technical', icon: Zap, title: 'Technical Panel', sub: 'Live scoring' },
  { to: '/teams', icon: Users, title: 'Manage Teams', sub: 'Clubs & countries' },
  { to: '/weigh-in', icon: Scale, title: 'Weigh-In', sub: 'Record body weight' },
];

export default function Dashboard() {
  const [stats, setStats] = useState({ competition: null, athletes: 0, sessions: 0, activeSessions: 0 });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [compRes, athletesRes, sessionsRes] = await Promise.all([
        api.get('/competitions/current'),
        api.get('/athletes'),
        api.get('/sessions'),
      ]);

      const competition = compRes.data?.data || null;
      const athletesCount = athletesRes.data?.count || athletesRes.data?.data?.length || 0;
      const sessionsCount = sessionsRes.data?.count || sessionsRes.data?.data?.length || 0;
      const sessionsData = sessionsRes.data?.data || [];
      const activeCount = sessionsData.filter((s) => s.status === 'in-progress' || s.status === 'active').length;

      setStats({ competition, athletes: athletesCount, sessions: sessionsCount, activeSessions: activeCount });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  return (
    <div>
      <PageHeader title="Overview" subtitle="Welcome back to LiftSync" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Link to="/competition">
          <Card className="p-5 flex items-center gap-4 h-full">
            <div className="w-11 h-11 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
              <Trophy size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-sm text-neutral-500 dark:text-neutral-400">Current Competition</div>
              <div
                className="text-lg font-bold text-neutral-900 dark:text-white leading-tight tracking-tight truncate"
                title={stats.competition?.name}
              >
                {stats.competition?.name || 'None'}
              </div>
            </div>
          </Card>
        </Link>
        <Link to="/athletes">
          <StatCard icon={Users} label="Athletes" value={stats.athletes} accentClassName="bg-blue-50 dark:bg-blue-900/20 text-blue-600" />
        </Link>
        <Link to="/sessions">
          <StatCard icon={CalendarRange} label="Sessions" value={stats.sessions} accentClassName="bg-purple-50 dark:bg-purple-900/20 text-purple-600" />
        </Link>
        <Link to="/technical">
          <StatCard icon={Activity} label="Active Sessions" value={stats.activeSessions} accentClassName="bg-green-50 dark:bg-green-900/20 text-green-600" />
        </Link>
      </div>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {QUICK_ACTIONS.map(({ to, icon: Icon, title, sub }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-3 px-4 py-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-accent/40 hover:bg-accent/5 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 group-hover:text-accent transition-colors shrink-0">
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-neutral-900 dark:text-white text-sm">{title}</div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">{sub}</div>
              </div>
              <ArrowRight size={16} className="text-neutral-300 group-hover:translate-x-0.5 group-hover:text-accent transition-all shrink-0" />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
