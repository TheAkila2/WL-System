const API_URL = 'https://lifting-social-backend.vercel.app/api';

function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/Mac/i.test(ua)) return 'mac';
  if (/Win/i.test(ua)) return 'windows';
  return null;
}

function buildButton({ label, url, primary }) {
  const a = document.createElement('a');
  a.href = url;
  // Ghost pill on this dark section needs light-on-dark styling, not the
  // default light-section ghost colors.
  a.className = primary ? 'pill-primary' : 'pill bg-transparent border border-white/30 text-white hover:border-white';
  a.textContent = label;
  return a;
}

export async function initDownloadSection() {
  const subtitle = document.getElementById('download-subtitle');
  const buttonsEl = document.getElementById('download-buttons');
  if (!subtitle || !buttonsEl) return;

  try {
    const res = await fetch(`${API_URL}/liftsync/latest-release`);
    const data = await res.json();

    if (!data.version || (!data.mac && !data.windows)) {
      subtitle.textContent = "Public downloads are launching soon. Reach out and we'll get you early access.";
      const requestBtn = document.createElement('a');
      requestBtn.href = 'mailto:theliftingsocial@gmail.com?subject=LiftSync%20Early%20Access';
      requestBtn.className = 'pill-primary';
      requestBtn.textContent = 'Request Early Access';
      buttonsEl.appendChild(requestBtn);
      return;
    }

    subtitle.textContent = `Free to download. Version ${data.version}.`;

    const platform = detectPlatform();
    const buttons = [];
    if (data.mac) {
      buttons.push({ key: 'mac', label: 'Download for macOS', url: data.mac.url });
    }
    if (data.windows) {
      buttons.push({ key: 'windows', label: 'Download for Windows', url: data.windows.url });
    }

    buttons.forEach((b) => {
      buttonsEl.appendChild(buildButton({ ...b, primary: b.key === platform || buttons.length === 1 }));
    });

    // Neither platform detected (or detection ambiguous) - make sure at
    // least one button reads as primary rather than showing two ghost pills.
    if (!buttonsEl.querySelector('.pill-primary') && buttonsEl.firstElementChild) {
      buttonsEl.firstElementChild.className = 'pill-primary';
    }
  } catch (error) {
    subtitle.textContent = "Public downloads are launching soon. Reach out and we'll get you early access.";
    const requestBtn = document.createElement('a');
    requestBtn.href = 'mailto:theliftingsocial@gmail.com?subject=LiftSync%20Early%20Access';
    requestBtn.className = 'pill-primary';
    requestBtn.textContent = 'Request Early Access';
    buttonsEl.appendChild(requestBtn);
  }
}
