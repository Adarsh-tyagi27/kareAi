const STATUS_STYLES = {
  completed: 'status-pill status-pill--good',
  scheduled: 'status-pill status-pill--info',
  cancelled: 'status-pill status-pill--danger',
};

export default function Consultations({ appointments = [] }) {
  const recentAppointments = [...appointments]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return (
    <section className="surface-card p-5 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="section-eyebrow">Visits</p>
          <h3 className="section-title mt-1.5">Recent consultations</h3>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {recentAppointments.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 px-6 py-12 text-center bg-slate-50/50 dark:bg-slate-800/20">
            <div className="relative mb-4">
              <div className="absolute inset-0 bg-blue-500/10 rounded-full blur-xl" />
              <span className="material-symbols-outlined relative z-10 text-5xl text-slate-300 dark:text-slate-600">calendar_add_on</span>
            </div>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">No recent consultations</h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-[240px]">
              You haven't booked any consultations yet. Schedule a visit with a specialist to get started.
            </p>
            <button 
              onClick={() => window.location.href = '/appointments'}
              className="mt-6 secondary-button py-2 px-6 text-xs shadow-sm bg-white dark:bg-slate-900"
            >
              Book Appointment
            </button>
          </div>
        ) : (
          recentAppointments.map((consult, index) => {
            const normalizedStatus = consult.status?.toLowerCase() || 'scheduled';
            const statusClass = STATUS_STYLES[normalizedStatus] || 'status-pill status-pill--warn';

            return (
              <div key={`${consult._id || consult.date}-${index}`} className="surface-subtle px-4 py-3.5 transition-all hover:border-slate-300">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <span className="material-symbols-outlined text-[20px]">medical_services</span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{consult.doctor_name || consult.doctorName}</p>
                      <p className="text-[11px] font-medium text-slate-400">Consultation record</p>
                    </div>
                  </div>

                  <div className="grid flex-1 gap-4 text-sm text-slate-500 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {new Date(`${consult.date}T00:00:00`).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Time</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">{consult.time || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p>
                      <div className="mt-1.5">
                        <span className={`${statusClass} text-[9px] px-2 py-0.5`}>{consult.status || 'Scheduled'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
