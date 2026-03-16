export default function Consultations({ appointments = [] }) {
  // Sort by date descending and take top 5
  const recentAppointments = [...appointments]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20";
      case 'scheduled': return "text-blue-600 bg-blue-50 dark:bg-blue-900/20";
      case 'cancelled': return "text-red-600 bg-red-50 dark:bg-red-900/20";
      default: return "text-amber-600 bg-amber-50 dark:bg-amber-900/20";
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold mb-6">Recent Consultations</h3>
      <div className="glass-card rounded-3xl overflow-hidden shadow-sm">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {recentAppointments.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No recent consultations found.
            </div>
          ) : (
            recentAppointments.map((consult, index) => (
              <div key={index} className="p-6 flex flex-wrap items-center gap-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center text-primary bg-primary/10">
                  <span className="material-symbols-outlined text-2xl">medical_services</span>
                </div>
                <div className="flex-1 min-w-[150px]">
                  <p className="font-bold text-slate-900 dark:text-white">{consult.doctor_name || consult.doctorName}</p>
                  <p className="text-sm text-slate-500">Consultation</p>
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Date</p>
                  <p className="text-sm font-semibold">
                    {new Date(`${consult.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(consult.status)}`}>{consult.status}</span>
                </div>
                <button 
                  onClick={() => alert(`Opening details for consultation with ${consult.doctor_name || consult.doctorName}...`)}
                  className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary hover:text-white transition-all group"
                  title="View Details"
                >
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
