export default function HealthScore({ profile = {}, appointments = [] }) {
  const calculateScore = () => {
    let score = 70;
    const hr = parseInt(profile.vitalsHr, 10);
    const spo2 = parseInt(profile.vitalsSpo2, 10);
    const completedApps = appointments.filter((appointment) => appointment.status?.toLowerCase() === 'completed').length;

    if (hr >= 60 && hr <= 85) score += 10;
    else if (hr) score += 5;

    if (spo2 >= 95) score += 10;
    else if (spo2) score += 5;

    if (completedApps > 0) score += Math.min(10, completedApps * 2);

    return Math.min(100, score);
  };

  const score = calculateScore();
  const rating = score >= 90 ? 'Excellent' : score >= 80 ? 'Good' : 'Fair';
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <section className="surface-card p-6 text-center sm:p-8">
      <p className="section-eyebrow">Health summary</p>
      <h3 className="section-title mt-2">Overall health score</h3>

      <div className="relative mx-auto mt-8 h-48 w-48">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" fill="none" r="45" stroke="#E2E8F0" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            fill="none"
            r="45"
            stroke={score >= 80 ? '#155EEF' : '#F79009'}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            strokeWidth="8"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-5xl font-bold text-slate-950">{score}</span>
          <span className="mt-1 text-xs font-bold uppercase tracking-[0.24em] text-slate-400">{rating}</span>
        </div>
      </div>

      <p className="mx-auto mt-5 max-w-xs text-sm leading-6 text-slate-500">
        Based on your logged vitals and recent consultation activity.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 text-left">
        <div className="surface-subtle p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">Vitals logged</p>
          <p className="mt-2 font-semibold text-emerald-600">Active</p>
        </div>
        <div className="surface-subtle p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">Consults</p>
          <p className="mt-2 font-semibold text-slate-950">{appointments.length}</p>
        </div>
      </div>
    </section>
  );
}
