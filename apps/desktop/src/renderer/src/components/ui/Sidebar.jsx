import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

export function Sidebar({ children }) {
  return (
    <aside
      className="w-60 shrink-0 h-screen sticky top-0 flex flex-col overflow-y-auto bg-white dark:bg-[#232329] border-r border-neutral-200 dark:border-white/10 px-3 pb-4"
      style={{ WebkitAppRegion: 'drag', paddingTop: '2.75rem' }}
    >
      {children}
    </aside>
  );
}

export function SidebarBrand({ children }) {
  return (
    <div className="px-3 py-2 mb-2 flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
      {children}
    </div>
  );
}

export function SidebarSection({ label, children }) {
  return (
    <div className="mb-4" style={{ WebkitAppRegion: 'no-drag' }}>
      {label && (
        <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {label}
        </div>
      )}
      <nav className="flex flex-col gap-0.5">{children}</nav>
    </div>
  );
}

export function SidebarItem({ to, icon: Icon, children }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-accent text-white'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
        }`
      }
    >
      {Icon && <Icon size={17} className="shrink-0" />}
      <span className="truncate">{children}</span>
    </NavLink>
  );
}

export function SidebarCollapsible({ icon: Icon, label, basePath, children }) {
  const location = useLocation();
  const basePaths = Array.isArray(basePath) ? basePath : [basePath];
  const isWithin = basePaths.some((p) => location.pathname.startsWith(p));
  const [open, setOpen] = useState(isWithin);

  return (
    <div className="mb-0.5">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isWithin && !open
            ? 'bg-accent text-white'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
        }`}
      >
        {Icon && <Icon size={17} className="shrink-0" />}
        <span className="flex-1 text-left truncate">{label}</span>
        <ChevronDown size={14} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="flex flex-col gap-0.5 mt-0.5 ml-1 pl-5 border-l border-neutral-200 dark:border-neutral-700">{children}</div>}
    </div>
  );
}

export function SidebarFooter({ children }) {
  return (
    <div className="mt-auto pt-3 border-t border-neutral-200 dark:border-neutral-800 px-3">{children}</div>
  );
}
