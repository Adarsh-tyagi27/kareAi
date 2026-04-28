import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const formatAppointmentDateLabel = (dateValue) => {
  if (!dateValue) {
    return '';
  }

  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(`${dateValue}T00:00:00`)
    : new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return dateValue;
  }

  return parsedDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export default function Hero({ nextAppointment }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || 'there';
  const appointmentMessage = nextAppointment
    ? `Your next appointment is with ${nextAppointment.doctorName || 'your doctor'} on ${formatAppointmentDateLabel(nextAppointment.date)} at ${nextAppointment.time || 'TBD'}.`
    : 'No upcoming appointments are scheduled yet. Book one now to stay ahead of your care plan.';

  return (
    <section className="surface-card relative overflow-hidden px-6 py-8 sm:px-10 sm:py-12 border-slate-50 dark:border-slate-800 shadow-sm">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      
      <div className="relative z-10 grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:items-center">
        <div className="max-w-2xl">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">Daily Overview</p>
          <h1 className="mt-4 font-black text-3xl tracking-tight text-slate-900 dark:text-white sm:text-4xl leading-tight">
            Good to see you, <span className="text-primary">{firstName}</span>.
          </h1>
          <p className="mt-4 text-sm font-medium leading-relaxed text-slate-500 max-w-lg">
            {appointmentMessage}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate('/diagnosis')}
              className="primary-button px-8 py-3.5 rounded-2xl shadow-xl shadow-primary/20"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Start Intake
            </button>
            <button
              onClick={() => navigate('/appointments')}
              className="secondary-button px-8 py-3.5 rounded-2xl border-slate-100 dark:border-slate-800"
            >
              <span className="material-symbols-outlined text-[18px]">calendar_month</span>
              Schedule Visit
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="bg-slate-50/50 dark:bg-slate-800/30 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 transition-all hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm group">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-primary transition-colors">Immediate Task</p>
            <p className="mt-3 font-black text-lg text-slate-900 dark:text-white tracking-tight">
              {nextAppointment ? 'Preparation ready' : 'Maintain momentum'}
            </p>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-500">
              {nextAppointment
                ? 'Review your medical history before the upcoming consultation.'
                : 'Schedule a diagnostic session to update your health profile.'}
            </p>
          </div>

          <div className="bg-slate-50/50 dark:bg-slate-800/30 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 transition-all hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm group">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-primary transition-colors">Workspace Status</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="font-black text-lg text-slate-900 dark:text-white tracking-tight">Cloud Secure</span>
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            </div>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-500">
              Your telemetry is encrypted and synchronized across clinical nodes.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
