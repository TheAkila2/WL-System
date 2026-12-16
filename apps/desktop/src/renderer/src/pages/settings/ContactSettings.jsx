import { Mail, Globe, MessageCircle } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';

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

export default function ContactSettings() {
  return (
    <div>
      <PageHeader title="Contact LiftingSocial" subtitle="Get in touch for support or feedback" />
      <Card className="p-8 max-w-xl text-center">
        <img src="./lifting-social-logo-full.png" alt="LiftingSocial" className="h-16 mx-auto mb-6" />
        <div className="space-y-1 text-left">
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
  );
}
