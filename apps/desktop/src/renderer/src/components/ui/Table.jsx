export function Table({ children }) {
  return (
    <div className="overflow-x-auto -mx-6">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function Thead({ children }) {
  return (
    <thead>
      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
        {children}
      </tr>
    </thead>
  );
}

export function Th({ children, className = '' }) {
  return <th className={`px-6 py-3 font-medium ${className}`}>{children}</th>;
}

export function Td({ children, className = '' }) {
  return <td className={`px-6 py-3.5 text-neutral-700 dark:text-neutral-300 ${className}`}>{children}</td>;
}

export function Tr({ children, className = '' }) {
  return (
    <tr className={`border-b border-neutral-100 dark:border-neutral-800/60 last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 ${className}`}>
      {children}
    </tr>
  );
}
