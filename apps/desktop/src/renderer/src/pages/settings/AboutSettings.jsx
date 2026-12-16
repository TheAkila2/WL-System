import { useEffect, useState } from 'react';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { getLicenseInfo, verifyLicenseOnline, storeLicense } from '../../services/licenseApi';

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <span className="text-sm text-neutral-500 dark:text-neutral-400">{label}</span>
      <span className="text-sm font-medium text-neutral-900 dark:text-white">{value}</span>
    </div>
  );
}

const PLATFORM_LABELS = {
  darwin: 'macOS',
  win32: 'Windows',
  linux: 'Linux',
};

const STATUS_LABELS = {
  active: 'Active',
  revoked: 'Revoked',
};

function LicenseCard() {
  const [license, setLicense] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);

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

  if (!license) return null;

  return (
    <Card className="p-6 max-w-xl mt-6">
      <Row label="Licensed to" value={license.name ? `${license.name} (${license.email})` : license.email} />
      <Row label="Status" value={STATUS_LABELS[license.status] || license.status} />
      <Row label="Expires" value={new Date(license.expiresAt).toLocaleDateString()} />
      <div className="pt-4">
        <Button variant="secondary" onClick={handleCheckNow} disabled={checking}>
          {checking ? 'Checking…' : 'Check Now'}
        </Button>
        {error && <p className="text-sm text-red-600 dark:text-red-400 mt-2">{error}</p>}
      </div>
    </Card>
  );
}

export default function AboutSettings() {
  const [systemInfo, setSystemInfo] = useState(null);
  useEffect(() => {
    api.get('/system/info').then((res) => setSystemInfo(res.data.data));
  }, []);

  const platform = window.liftsync?.platform;

  return (
    <div>
      <PageHeader title="About" subtitle="LiftingSocial LiftSync" />
      <Card className="p-6 max-w-xl">
        <Row label="App" value="LiftingSocial LiftSync" />
        <Row label="Version" value={systemInfo?.version || window.liftsync?.appVersion || '1.0.0'} />
        <Row label="Platform" value={PLATFORM_LABELS[platform] || platform || 'Unknown'} />
      </Card>
      <LicenseCard />
      <div className="flex items-center gap-2 mt-6 max-w-xl">
        <span className="text-xs text-neutral-400 dark:text-neutral-500">Powered by</span>
        <img
          src="./liftingsocial-logo-black.png"
          alt="LiftingSocial"
          className="h-4 w-auto dark:hidden"
        />
        <img
          src="./liftingsocial-logo-white.png"
          alt="LiftingSocial"
          className="h-4 w-auto hidden dark:block"
        />
      </div>
    </div>
  );
}
