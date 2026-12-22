// Self-serve LiftSync activation codes, entirely on this page - sign in
// with Google, generate a 10-day code, no navigation to the main
// LiftingSocial site at all. Reuses the same backend auth/licensing API
// the main site uses; the only new piece is doing the OAuth round-trip
// against this page's own origin instead of theliftingsocial.com's.

const API_URL = 'https://lifting-social-backend.vercel.app/api';
const GOOGLE_CLIENT_ID = '537370536915-qr114moc8a0lfi9cggis1g9j92fcnutr.apps.googleusercontent.com';
const STATE_KEY = 'liftsyncOAuthState';
const TOKEN_KEY = 'liftsyncAuthToken';

function redirectUri() {
  // Must exactly match what's sent to Google and what's registered as an
  // authorized redirect URI for this OAuth client - the page's own root,
  // with no query string.
  return `${window.location.origin}${window.location.pathname}`;
}

function startGoogleSignIn() {
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE_KEY, state);

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
    access_type: 'online',
  });

  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function exchangeCodeForToken(code) {
  const res = await fetch(`${API_URL}/auth/google/callback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirectUri: redirectUri() }),
  });
  if (!res.ok) throw new Error('Could not complete Google sign-in. Please try again.');
  const data = await res.json();
  const token = data.data?.token || data.token;
  if (!token) throw new Error('Sign-in succeeded but no session was returned.');
  return token;
}

async function generateCode(token) {
  const res = await fetch(`${API_URL}/liftsync/self-serve/generate-code`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Could not generate an activation code. Please try again.');
  return res.json();
}

function renderCodeResult(container, { code, expires_at }) {
  container.innerHTML = '';

  const label = document.createElement('p');
  label.className = 'text-white/50 text-[11px] font-semibold uppercase tracking-widest mb-2';
  label.textContent = 'Your activation code';
  container.appendChild(label);

  const row = document.createElement('div');
  row.className = 'flex items-center justify-center gap-2 mb-3';

  const codeEl = document.createElement('code');
  codeEl.className = 'text-2xl font-mono font-bold text-white tracking-wider';
  codeEl.textContent = code;
  row.appendChild(codeEl);

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0';
  copyBtn.setAttribute('aria-label', 'Copy code');
  copyBtn.textContent = '⧉';
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(code);
    copyBtn.textContent = '✓';
    setTimeout(() => {
      copyBtn.textContent = '⧉';
    }, 1500);
  });
  row.appendChild(copyBtn);
  container.appendChild(row);

  const expiry = document.createElement('p');
  expiry.className = 'text-white/40 text-[12px]';
  expiry.textContent = `Valid until ${new Date(expires_at).toLocaleDateString()} - enter this in LiftSync's activation screen.`;
  container.appendChild(expiry);
}

function renderSignInButton(container, onClick) {
  container.innerHTML = '';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pill-primary';
  btn.textContent = 'Sign in with Google to get your code';
  btn.addEventListener('click', onClick);
  container.appendChild(btn);
}

function renderError(container, message, onRetry) {
  container.innerHTML = '';
  const p = document.createElement('p');
  p.className = 'text-red-300 text-[13px] mb-3';
  p.textContent = message;
  container.appendChild(p);
  renderSignInButton(container, onRetry);
  container.insertBefore(p, container.firstChild);
}

export async function initSelfServeCode() {
  const container = document.getElementById('self-serve-code');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const returnedState = params.get('state');
  const oauthError = params.get('error');

  const start = () => startGoogleSignIn();

  if (oauthError) {
    renderError(container, oauthError === 'access_denied' ? 'Sign-in was cancelled.' : 'Sign-in failed.', start);
    return;
  }

  if (code) {
    // Clean the OAuth params out of the URL regardless of outcome, so a
    // refresh doesn't try to redeem the same code twice.
    window.history.replaceState({}, '', window.location.pathname + window.location.hash);

    const savedState = sessionStorage.getItem(STATE_KEY);
    sessionStorage.removeItem(STATE_KEY);
    if (!returnedState || returnedState !== savedState) {
      renderError(container, 'Invalid sign-in state. Please try again.', start);
      return;
    }

    container.innerHTML = '<p class="text-white/50 text-[13px]">Signing in...</p>';
    try {
      const token = await exchangeCodeForToken(code);
      sessionStorage.setItem(TOKEN_KEY, token);
      container.innerHTML = '<p class="text-white/50 text-[13px]">Generating your code...</p>';
      const activationCode = await generateCode(token);
      renderCodeResult(container, activationCode);
    } catch (err) {
      renderError(container, err.message || 'Something went wrong. Please try again.', start);
    }
    return;
  }

  // Already have a session from earlier this visit - skip straight to
  // generating/showing the code without asking to sign in again.
  const existingToken = sessionStorage.getItem(TOKEN_KEY);
  if (existingToken) {
    container.innerHTML = '<p class="text-white/50 text-[13px]">Loading your code...</p>';
    try {
      const activationCode = await generateCode(existingToken);
      renderCodeResult(container, activationCode);
      return;
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  renderSignInButton(container, start);
}
