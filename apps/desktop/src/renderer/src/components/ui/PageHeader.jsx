export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-[28px] font-bold text-neutral-900 dark:text-white tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

const BANNER_VARIANTS = {
  info: 'bg-blue-50 dark:bg-blue-500/10 border-blue-400 text-blue-900 dark:text-blue-200',
  warning: 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 text-amber-900 dark:text-amber-200',
  success: 'bg-green-50 dark:bg-green-500/10 border-green-400 text-green-900 dark:text-green-200',
  danger: 'bg-red-50 dark:bg-red-500/10 border-red-400 text-red-900 dark:text-red-200',
};

export function Banner({ variant = 'info', icon: Icon, title, children, actions }) {
  return (
    <div className={`flex items-start gap-3 p-4 rounded-2xl border-l-4 mb-4 ${BANNER_VARIANTS[variant]}`}>
      {Icon && <Icon size={20} className="shrink-0 mt-0.5" />}
      <div className="flex-1">
        {title && <h3 className="font-semibold mb-0.5">{title}</h3>}
        <div className="text-sm opacity-90">{children}</div>
        {actions && <div className="mt-3">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4 text-neutral-400">
          <Icon size={22} />
        </div>
      )}
      <h3 className="text-base font-semibold text-neutral-900 dark:text-white mb-1">{title}</h3>
      {description && <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
