export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`bg-white dark:bg-[#28282f] border border-neutral-200 dark:border-white/10 rounded-[20px] shadow-sm dark:shadow-none ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, sub, accentClassName = 'bg-accent/10 text-accent' }) {
  return (
    <Card className="p-5 flex items-center gap-4">
      {Icon && (
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentClassName}`}>
          <Icon size={20} />
        </div>
      )}
      <div className="min-w-0">
        <div className="text-sm text-neutral-500 dark:text-neutral-400">{label}</div>
        <div className="text-[26px] font-bold text-neutral-900 dark:text-white leading-tight tracking-tight">
          {value}
        </div>
        {sub && <div className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">{sub}</div>}
      </div>
    </Card>
  );
}
