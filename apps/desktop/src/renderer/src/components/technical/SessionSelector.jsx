import { Lock, Activity } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

const STATUS_VARIANTS = {
  'in-progress': 'success',
  scheduled: 'default',
  completed: 'accent',
  cancelled: 'danger',
};

export default function SessionSelector({ sessions, onSelectSession, loading }) {
  const LIVE_READY_STATES = ['ready_to_start', 'active', 'snatch_active', 'snatch_complete', 'clean_jerk_active'];
  const LIVE_READY_STATUSES = ['in-progress'];

  const isSessionLiveReady = (session) => {
    const state = (session?.state || '').toLowerCase();
    const status = (session?.status || '').toLowerCase();
    return LIVE_READY_STATES.includes(state) || LIVE_READY_STATUSES.includes(status);
  };

  if (loading) {
    return <Card className="p-12 text-center text-neutral-500 dark:text-neutral-400">Loading sessions…</Card>;
  }

  if (sessions.length === 0) {
    return (
      <Card className="p-12 text-center">
        <p className="text-neutral-600 dark:text-neutral-300 mb-1">No sessions available</p>
        <p className="text-sm text-neutral-400 dark:text-neutral-500">Create a session from the Sessions page</p>
      </Card>
    );
  }

  return (
    <Card className="p-8">
      <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-6">Select Session</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sessions.map((session) => {
          const liveReady = isSessionLiveReady(session);
          return (
            <button
              key={session.id}
              onClick={() => liveReady && onSelectSession(session)}
              disabled={!liveReady}
              title={liveReady ? 'Open technical sheet' : 'Session must be started before live controls are available'}
              className={`text-left p-5 rounded-2xl border transition-all ${
                liveReady
                  ? 'border-neutral-200 dark:border-white/10 bg-white dark:bg-[#28282f] hover:border-accent/40 hover:shadow-sm cursor-pointer'
                  : 'border-neutral-100 dark:border-white/5 bg-neutral-50 dark:bg-white/[0.02] cursor-not-allowed'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <h3 className="font-semibold text-neutral-900 dark:text-white leading-snug">{session.name}</h3>
                <Badge variant={STATUS_VARIANTS[session.status] || 'default'} className="shrink-0">
                  {session.status}
                </Badge>
              </div>
              {session.competition && (
                <p className="text-xs text-neutral-400 dark:text-neutral-500">{session.competition.name}</p>
              )}
              <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-white/5">
                {liveReady ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                    <Activity size={12} /> Live controls available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-neutral-400 dark:text-neutral-500">
                    <Lock size={12} /> Unlocks after session start
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
