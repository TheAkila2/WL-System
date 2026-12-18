import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { Input, Label } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { getLicenseInfo } from '../services/licenseApi';

export default function SetupPage() {
  const { bootstrap } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // The Google account signed into during licensing is already known -
  // reuse that email/name here instead of asking again.
  useEffect(() => {
    getLicenseInfo().then((info) => {
      if (!info) return;
      setEmail(info.email);
      setName((current) => current || info.name || '');
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await bootstrap(name, email, password);
      navigate('/');
    } catch (error) {
      // AuthContext already surfaces a toast on failure.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      headline="Set up LiftSync"
      tagline="Create the first admin account for this install. This account is local to this computer - nothing is sent anywhere."
    >
      <h1 className="text-xl font-semibold text-neutral-900 dark:text-white mb-1">Create admin account</h1>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">This runs once, the first time LiftSync starts.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required autoFocus />
        </div>
        <div>
          <Label>Password</Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            minLength={8}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create Admin Account'}
        </Button>
      </form>
    </AuthSplitLayout>
  );
}
