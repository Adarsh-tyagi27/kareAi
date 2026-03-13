export default function HealthScore({ score = 85 }) {
  return (
    <div className="glass-card rounded-3xl p-8 flex flex-col items-center text-center shadow-lg">
      <h3 className="text-xl font-bold mb-8">Overall Health Score</h3>
      <div className="relative w-48 h-48 mb-8">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle className="text-slate-100 dark:text-slate-800" cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeWidth="8"></circle>
          <circle className="text-primary rounded-full transition-all duration-1000 ease-out" cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeDasharray="282.7" strokeDashoffset="42.4" strokeWidth="8"></circle>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black">{score}</span>
          <span className="text-xs text-slate-500 font-bold uppercase tracking-widest">Excellent</span>
        </div>
      </div>
      <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">Your health score has improved by <span className="text-green-500 font-bold">5 points</span> since your last assessment.</p>
      <div className="grid grid-cols-2 gap-4 w-full">
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Nutrition</p>
          <p className="text-sm font-bold">92%</p>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Activity</p>
          <p className="text-sm font-bold">78%</p>
        </div>
      </div>
    </div>
  );
}
