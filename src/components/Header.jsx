export default function Header() {
  return (
    <header className="sticky top-0 z-10 px-8 py-6 flex items-center justify-between bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50">
      <div className="flex items-center gap-4">
        <button className="lg:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
          <span className="material-symbols-outlined">menu</span>
        </button>
        <h2 className="text-xl font-bold tracking-tight">Health Overview</h2>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
          <input className="bg-slate-100 dark:bg-slate-800 border-none rounded-xl pl-10 pr-4 py-2 text-sm w-64 focus:ring-2 focus:ring-primary/20" placeholder="Search records..." type="text"/>
        </div>
        <button className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 relative">
          <span className="material-symbols-outlined">notifications</span>
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
      </div>
    </header>
  );
}
