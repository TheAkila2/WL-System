import { Monitor, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';

const OPTIONS = [
  { id: 'system', label: 'System', description: "Follows your device's appearance setting", icon: Monitor },
  { id: 'light', label: 'Light', description: 'Always use light mode', icon: Sun },
  { id: 'dark', label: 'Dark', description: 'Always use dark mode', icon: Moon },
];

export default function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  return (
    <div>
      <PageHeader title="Appearance" subtitle="Choose how LiftSync looks" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
        {OPTIONS.map(({ id, label, description, icon: Icon }) => (
          <Card
            key={id}
            onClick={() => setTheme(id)}
            className={`p-5 cursor-pointer transition-colors ${
              theme === id ? '!border-accent ring-1 ring-accent' : 'hover:border-neutral-300 dark:hover:border-neutral-600'
            }`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${theme === id ? 'bg-accent text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'}`}>
              <Icon size={18} />
            </div>
            <div className="font-semibold text-neutral-900 dark:text-white text-sm mb-1">{label}</div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">{description}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
