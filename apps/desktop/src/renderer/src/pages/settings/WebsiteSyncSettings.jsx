import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Monitor } from 'lucide-react';

// The live-scoreboard side of this (theliftingsocial.com's /live pages)
// reads directly from the old web system's Supabase tables, not from any
// webhook this app could push to - making this real requires a proper data
// mirror into that Supabase schema, not just a settings toggle. Parked as
// "coming soon" until that's built, rather than shipping a control that
// silently does nothing.
export default function WebsiteSyncSettings() {
  return (
    <div>
      <PageHeader
        title="Website Sync"
        subtitle="Push the live leaderboard to a Lifting Social event page"
        actions={<Badge variant="default">Coming soon</Badge>}
      />
      <Card className="p-12 max-w-xl text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
          <Monitor size={20} className="text-neutral-400" />
        </div>
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">Not available yet</h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          LiftSync works completely offline and doesn't need this. We're still building the pipeline that shows your
          live scores on a Lifting Social event page - check back in a future update.
        </p>
      </Card>
    </div>
  );
}
