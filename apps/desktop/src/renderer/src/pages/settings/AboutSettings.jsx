import { useEffect, useState } from 'react';
import { Mail, Globe, MessageCircle } from 'lucide-react';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';

const PLATFORM_LABELS = {
  darwin: 'macOS',
  win32: 'Windows',
  linux: 'Linux',
};

const CONTACTS = [
  {
    icon: Mail,
    label: 'Email',
    value: 'theliftingsocial@gmail.com',
    href: 'mailto:theliftingsocial@gmail.com',
  },
  {
    icon: Globe,
    label: 'Website',
    value: 'www.theliftingsocial.com',
    href: 'https://www.theliftingsocial.com',
  },
  {
    icon: MessageCircle,
    label: 'WhatsApp Hotline',
    value: '+94 76 482 9645',
    href: 'https://wa.me/94764829645',
  },
];

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <span className="text-sm text-neutral-500 dark:text-neutral-400">{label}</span>
      <span className="text-sm font-medium text-neutral-900 dark:text-white">{value}</span>
    </div>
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
      <PageHeader title="About & Contact" subtitle="LiftSync - a LiftingSocial product" />

      <div className="grid gap-6 max-w-3xl lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <img src="/logo-mark.png" alt="LiftSync" className="w-10 h-10 rounded-xl object-cover shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">LiftSync</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Weightlifting competition management</p>
            </div>
          </div>
          <Row label="Version" value={systemInfo?.version || window.liftsync?.appVersion || '1.0.0'} />
          <Row label="Platform" value={PLATFORM_LABELS[platform] || platform || 'Unknown'} />
          <div className="flex items-center gap-2 mt-5 pt-5 border-t border-neutral-100 dark:border-neutral-800">
            <span className="text-xs text-neutral-400 dark:text-neutral-500">Powered by</span>
            <img src="/liftingsocial-logo-black.png" alt="LiftingSocial" className="h-4 w-auto dark:hidden" />
            <img
              src="/liftingsocial-logo-white.png"
              alt="LiftingSocial"
              className="h-4 w-auto hidden dark:block"
            />
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">Get in touch</h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">Support, feedback, or questions</p>
          <div>
            {CONTACTS.map(({ icon: Icon, label, value, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 py-3.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 rounded-lg px-2 -mx-2 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
                  <Icon size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">{label}</div>
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{value}</div>
                </div>
              </a>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
