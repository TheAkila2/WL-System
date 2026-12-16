import { useEffect, useState, useCallback } from 'react';
import { AuthSplitLayout } from './AuthSplitLayout';
import { Input, Label } from './ui/Input';
import { Button } from './ui/Button';
import {
  getLicenseStatus,
  getLicenseInfo,
  googleSignIn,
  activateLicense,
  verifyLicenseOnline,
  storeLicense,
} from '../services/licenseApi';

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-neutral-200 dark:border-neutral-700 border-t-accent" />
    </div>
  );
}

function BlockedScreen({ reason, onRetry, retrying }) {
  const message =
    reason === 'revoked'
      ? 'Your LiftSync license has been revoked.'
      : reason === 'clock-rollback-detected'
        ? "Your computer's clock appears to have changed. Please reconnect to verify your license."
        : 'Your LiftSync license has expired.';

  return (
    <AuthSplitLayout
      headline="License expired"
      tagline="Connect to the internet to renew your license, or contact LiftingSocial for help."
    >
      <h1 className="text-xl font-semibold text-neutral-900 dark:text-white mb-1">{message}</h1>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
        Reconnect to the internet and try again, or reach out to{' '}
        <a href="mailto:theliftingsocial@gmail.com" className="text-accent">
          theliftingsocial@gmail.com
        </a>
        .
      </p>
      <Button onClick={onRetry} disabled={retrying} className="w-full">
        {retrying ? 'Checking…' : 'Try Again'}
      </Button>
    </AuthSplitLayout>
  );
}

function GoogleStep({ onSignedIn }) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState(null);

  async function handleClick() {
    setSigningIn(true);
    setError(null);
    try {
      const result = await googleSignIn();
      onSignedIn(result);
    } catch (err) {
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <AuthSplitLayout
      headline="Welcome to LiftSync"
      tagline="Sign in with Google to activate this installation. This is a one-time step - LiftSync runs fully offline afterward."
    >
      <h1 className="text-xl font-semibold text-neutral-900 dark:text-white mb-1">Sign in to activate</h1>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
        Step 1 of 2 - sign in with the Google account you'll use for LiftSync.
      </p>
      {error && <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>}
      <Button onClick={handleClick} disabled={signingIn} className="w-full">
        {signingIn ? 'Opening browser…' : 'Sign in with Google'}
      </Button>
    </AuthSplitLayout>
  );
}

function ActivationStep({ pendingToken, email, onActivated }) {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { payload, signature } = await activateLicense(pendingToken, code);
      await storeLicense(payload, signature);
      onActivated();
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not activate this code. Please check it and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout
      headline="Almost there"
      tagline="Enter the activation code LiftingSocial gave you. Codes are issued per installation and have an expiry date."
    >
      <h1 className="text-xl font-semibold text-neutral-900 dark:text-white mb-1">Enter your activation code</h1>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
        Step 2 of 2 - signed in as {email}.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Activation code</Label>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="LIFT-XXXX-XXXX"
            required
            autoFocus
            className="uppercase tracking-wider"
          />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Activating…' : 'Activate LiftSync'}
        </Button>
      </form>
    </AuthSplitLayout>
  );
}

// Sits in front of the entire app (including /setup and /login): a one-time
// (or periodic, if a license expires) Google sign-in + activation code gate.
// Deliberately separate from the local wl_users login underneath - once
// passed, it never re-prompts just because someone logs out of a local role
// account, only when the cached license itself actually expires.
export default function LicenseGate({ children }) {
  const [status, setStatus] = useState(null); // null = loading
  const [pending, setPending] = useState(null); // { pendingToken, email } once Google step is done
  const [retrying, setRetrying] = useState(false);
  const [banner, setBanner] = useState(null);

  const refresh = useCallback(async () => {
    const result = await getLicenseStatus();
    setStatus(result);
    return result;
  }, []);

  useEffect(() => {
    refresh().catch(() => setStatus({ state: 'no-license' }));
  }, [refresh]);

  // Opportunistic background re-verify once a valid/grace license is
  // confirmed - refreshes the cached record so admin-side revocation or
  // expiry edits propagate next time, without ever blocking this session.
  useEffect(() => {
    if (status?.state !== 'valid' && status?.state !== 'grace') return;
    if (status.state === 'grace') setBanner(status.reason);

    let cancelled = false;
    (async () => {
      try {
        const info = await getLicenseInfo();
        if (!info) return;
        const { payload, signature } = await verifyLicenseOnline(info.email, info.googleId);
        if (cancelled) return;
        await storeLicense(payload, signature);
      } catch {
        // Offline or the server is unreachable - fine, keep using the
        // cached license as-is.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.state]);

  async function handleRetry() {
    setRetrying(true);
    try {
      await refresh();
    } finally {
      setRetrying(false);
    }
  }

  if (status === null) return <LoadingScreen />;

  if (status.state === 'blocked') {
    return <BlockedScreen reason={status.reason} onRetry={handleRetry} retrying={retrying} />;
  }

  if (status.state === 'tampered' || status.state === 'no-license') {
    if (!pending) {
      return <GoogleStep onSignedIn={(result) => setPending(result)} />;
    }
    return (
      <ActivationStep
        pendingToken={pending.pendingToken}
        email={pending.email}
        onActivated={() => {
          setPending(null);
          refresh();
        }}
      />
    );
  }

  return (
    <>
      {banner && (
        <div className="bg-amber-500 text-white text-sm text-center py-1.5 px-4">
          Your LiftSync license has expired - reconnect to the internet to renew. The app will keep working until
          you restart it.
        </div>
      )}
      {children}
    </>
  );
}
