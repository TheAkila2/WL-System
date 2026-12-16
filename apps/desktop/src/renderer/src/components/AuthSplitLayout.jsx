export function AuthSplitLayout({ headline, tagline, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-100 dark:bg-neutral-950 p-6">
      <div className="w-full max-w-4xl bg-white dark:bg-neutral-900 rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        <div className="md:w-5/12 p-10 bg-gradient-to-br from-accent to-indigo-600 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-white/10" />
          <div className="relative">
            <img src="./logo-mark.png" alt="LiftSync" className="w-10 h-10 rounded-xl object-cover mb-8" />
            <h2 className="text-2xl font-semibold leading-snug mb-3">{headline}</h2>
            <p className="text-white/80 text-sm leading-relaxed">{tagline}</p>
          </div>
          <div className="relative flex items-center gap-2 mt-10">
            <span className="text-xs text-white/60">by</span>
            <img src="./liftingsocial-logo-white.png" alt="LiftingSocial" className="h-4 w-auto opacity-80" />
          </div>
        </div>
        <div className="md:w-7/12 p-10 flex flex-col justify-center">{children}</div>
      </div>
    </div>
  );
}
