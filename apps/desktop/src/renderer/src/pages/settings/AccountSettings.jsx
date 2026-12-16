import { useAuth } from '../../contexts/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <span className="text-sm text-neutral-500 dark:text-neutral-400">{label}</span>
      <span className="text-sm font-medium text-neutral-900 dark:text-white">{value}</span>
    </div>
  );
}

export default function AccountSettings() {
  const { user, logout } = useAuth();
  return (
    <div>
      <PageHeader title="Account" subtitle="Your admin account for this install" />
      <Card className="p-6 max-w-xl">
        <Row label="Name" value={user?.name} />
        <Row label="Email" value={user?.email} />
        <Row label="Role" value={<span className="capitalize">{user?.role}</span>} />
        <div className="pt-6">
          <Button variant="danger" onClick={logout}>
            Sign Out
          </Button>
        </div>
      </Card>
    </div>
  );
}
