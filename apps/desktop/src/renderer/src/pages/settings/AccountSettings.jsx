import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { getLicenseInfo, verifyLicenseOnline, storeLicense, renewLicense, clearLicense } from '../../services/licenseApi';

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <span className="text-sm text-neutral-500 dark:text-neutral-400">{label}</span>
      <span className="text-sm font-medium text-neutral-900 dark:text-white">{value}</span>
    </div>
  );
}

const STATUS_LABELS = {
  active: 'Active',
  revoked: 'Revoked',
};

function LicenseCard() {
  const [license, setLicense] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const [renewing, setRenewing] = useState(false);
  const [showRenewForm, setShowRenewForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [renewError, setRenewError] = useState(null);

  function load() {
    getLicenseInfo().then(setLicense);
  }

  useEffect(load, []);

  async function handleCheckNow() {
    setChecking(true);
    setError(null);
    try {
      const info = await getLicenseInfo();
      if (!info) return;
      const { payload, signature } = await verifyLicenseOnline(info.email, info.googleId);
      await storeLicense(payload, signature);
      load();
    } catch {
      setError('Could not reach the licensing server. Check your internet connection and try again.');
    } finally {
      setChecking(false);
    }
  }

  async function handleRenew(e) {
    e.preventDefault();
    setRenewing(true);
    setRenewError(null);
    try {
      const { payload, signature } = await renewLicense(license.googleId, newCode);
      await storeLicense(payload, signature);
      setNewCode('');
      setShowRenewForm(false);
      load();
    } catch (err) {
      setRenewError(err?.response?.data?.message || 'Could not activate this code. Please check it and try again.');
    } finally {
      setRenewing(false);
    }
  }

  if (!license) return null;

  return (
    <Card className="p-6 max-w-xl mt-6">
      <h2 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">License</h2>
      <Row label="Licensed to" value={license.name ? `${license.name} (${license.email})` : license.email} />
      <Row label="Status" value={STATUS_LABELS[license.status] || license.status} />
      <Row label="Expires" value={new Date(license.expiresAt).toLocaleDateString()} />

      {showRenewForm ? (
        <form onSubmit={handleRenew} className="pt-4 space-y-3">
          <Input
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="LIFT-XXXX-XXXX"
            className="uppercase tracking-wider"
            required
            autoFocus
          />
          {renewError && <p className="text-sm text-red-600 dark:text-red-400">{renewError}</p>}
          <div className="flex gap-3">
            <Button type="submit" disabled={renewing}>
              {renewing ? 'Activating…' : 'Activate'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowRenewForm(false);
                setRenewError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="pt-4 flex gap-3">
          <Button variant="secondary" onClick={handleCheckNow} disabled={checking}>
            {checking ? 'Checking…' : 'Check Now'}
          </Button>
          <Button variant="secondary" onClick={() => setShowRenewForm(true)}>
            Renew with New Code
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-red-600 dark:text-red-400 mt-2">{error}</p>}
    </Card>
  );
}

export default function AccountSettings() {
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (
      !window.confirm(
        'This signs out of LiftSync on this computer. You\'ll need to sign in with Google and your activation code again to use the app - your competition data stays untouched.'
      )
    ) {
      return;
    }
    setSigningOut(true);
    await clearLicense();
    logout();
    // LicenseGate re-checks and shows the Google sign-in gate again - no
    // full page reload (that hit the SPA at its current nested route
    // directly rather than through client-side routing, and came back blank).
    window.dispatchEvent(new Event('liftsync:license-cleared'));
  }

  return (
    <div>
      <PageHeader title="Account" subtitle="Your admin account for this install" />
      <Card className="p-6 max-w-xl">
        <Row label="Name" value={user?.name} />
        <Row label="Email" value={user?.email} />
        <Row label="Role" value={<span className="capitalize">{user?.role}</span>} />
        <div className="pt-6">
          <Button variant="danger" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign Out'}
          </Button>
        </div>
      </Card>
      <LicenseCard />
    </div>
  );
}
