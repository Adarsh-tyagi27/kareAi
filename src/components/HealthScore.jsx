export default function HealthScore({ profile = {}, appointments = [] }) {
  // Simple algorithm to calculate dynamic score
  const calculateScore = () => {
    let score = 70; // Base score
    const hr = parseInt(profile.vitalsHr, 10);
    const spo2 = parseInt(profile.vitalsSpo2, 10);
    const completedApps = appointments.filter(a => a.status?.toLowerCase() === 'completed').length;

    if (hr >= 60 && hr <= 85) score += 10;
    else if (hr) score += 5; // Has some HR logged
    if (spo2 >= 95) score += 10;
    else if (spo2) score += 5; // Has SpO2 logged

    if (completedApps > 0) score += Math.min(10, completedApps * 2);
    
    return Math.min(100, score);
  };

  const score = calculateScore();
  const getRating = (s) => s >= 90 ? 'Excellent' : s >= 80 ? 'Good' : 'Fair';
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="glass-card rounded-3xl p-8 flex flex-col items-center text-center shadow-lg">
      <h3 className="text-xl font-bold mb-8">Overall Health Score</h3>
      <div className="relative w-48 h-48 mb-6">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle className="text-slate-100 dark:text-slate-800" cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeWidth="8"></circle>
          <circle 
            className={`${score >= 80 ? 'text-primary' : 'text-amber-500'} rounded-full transition-all duration-1000 ease-out`} 
            cx="50" cy="50" fill="none" r="45" stroke="currentColor" 
            strokeDasharray={circumference} 
            strokeDashoffset={offset} 
            strokeWidth="8">
          </circle>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black">{score}</span>
          <span className="text-xs text-slate-500 font-bold uppercase tracking-widest">{getRating(score)}</span>
        </div>
      </div>
      <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
        Based on your current logged vitals and recent consultations.
      </p>
      <div className="grid grid-cols-2 gap-4 w-full">
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex flex-col items-center justify-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Vitals Logged</p>
          <p className="text-sm font-bold text-emerald-600">Active</p>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex flex-col items-center justify-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Consults</p>
          <p className="text-sm font-bold text-blue-600">{appointments.length}</p>
        </div>
      </div>
    </div>
  );
}
