import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input, Label } from '../../components/ui/Input';

export default function WebsiteSyncSettings() {
  const [enabled, setEnabled] = useState(false);
  const [url, setUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/system/website-sync')
      .then((res) => {
        setEnabled(res.data.data.enabled);
        setUrl(res.data.data.url);
        setApiKey(res.data.data.apiKey);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/system/website-sync', { enabled, url, apiKey });
      toast.success('Website sync settings saved');
    } catch (error) {
      toast.error('Failed to save website sync settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Website Sync"
        subtitle="Optional: push the live leaderboard to a Lifting Social event page"
        actions={<Badge variant={enabled ? 'success' : 'default'}>{enabled ? 'Enabled' : 'Disabled'}</Badge>}
      />
      {loading ? (
        <Card className="p-12 text-center text-neutral-500">Loading...</Card>
      ) : (
        <Card className="p-6 max-w-xl">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            LiftSync works completely offline without this. Enable it only if you want to show live scores on your
            Lifting Social event page.
          </p>
          <div className="space-y-4">
            <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 cursor-pointer">
              <span className="text-sm font-medium text-neutral-900 dark:text-white">Enable website sync</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-300 text-accent focus:ring-accent"
              />
            </label>
            <div>
              <Label>Event API URL</Label>
              <Input
                placeholder="https://theliftingsocial.com/api/events/.../sync"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div>
              <Label>API Key</Label>
              <Input
                type="password"
                placeholder="Generated from the Lifting Social admin dashboard"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
