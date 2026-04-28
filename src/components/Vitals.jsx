import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const VITAL_CONFIG = [
  {
    key: 'bp',
    label: 'Blood pressure',
    icon: 'blood_pressure',
    unit: 'mmHg',
    status: 'Stable',
    accent: 'rose',
  },
  {
    key: 'hr',
    label: 'Heart rate',
    icon: 'favorite',
    unit: 'bpm',
    status: 'Optimal',
    accent: 'blue',
  },
  {
    key: 'spo2',
    label: 'Oxygen level',
    icon: 'air',
    unit: '%',
    status: 'Normal',
    accent: 'emerald',
  },
];

const ACCENT_STYLES = {
  rose: 'bg-rose-50 text-rose-600',
  blue: 'bg-blue-50 text-blue-600',
  emerald: 'bg-emerald-50 text-emerald-600',
};

export default function Vitals({ profile = {} }) {
  const { apiFetch } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [vitals, setVitals] = useState({
    bp: profile.vitalsBp || '120/80',
    hr: profile.vitalsHr || 72,
    spo2: profile.vitalsSpo2 || 98,
  });

  useEffect(() => {
    setVitals({
      bp: profile.vitalsBp || '120/80',
      hr: profile.vitalsHr || 72,
      spo2: profile.vitalsSpo2 || 98,
    });
  }, [profile]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'POST',
        body: JSON.stringify({
          ...profile,
          vitalsBp: vitals.bp,
          vitalsHr: parseInt(vitals.hr, 10) || 72,
          vitalsSpo2: parseInt(vitals.spo2, 10) || 98,
        }),
      });

      if (res.ok) {
        setIsEditing(false);
      } else {
        alert('Failed to save vitals.');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving vitals.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="surface-card p-6 sm:p-8 lg:p-10 border-slate-50 dark:border-slate-800 shadow-sm">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Biometric Telemetry</p>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tracking-tight">Vital Statistics</h3>
        </div>
        <button
          onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
          disabled={isSaving}
          className="secondary-button px-6 py-2.5 rounded-2xl border-slate-100 dark:border-slate-800 text-xs font-black uppercase tracking-widest"
        >
          <span className={`material-symbols-outlined text-[18px] ${isSaving ? 'animate-spin' : ''}`}>
            {isSaving ? 'refresh' : isEditing ? 'check' : 'edit_square'}
          </span>
          {isEditing ? 'Sync Data' : 'Update Vitals'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {VITAL_CONFIG.map((item) => (
          <div key={item.key} className="bg-slate-50/50 dark:bg-slate-800/30 p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 transition-all hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm group">
            <div className="flex items-center justify-between mb-6">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-white dark:bg-slate-700 shadow-sm border border-slate-100 dark:border-slate-700 ${item.accent === 'rose' ? 'text-rose-500' : item.accent === 'blue' ? 'text-sky-500' : 'text-teal-500'}`}>
                <span className="material-symbols-outlined !text-2xl">{item.icon}</span>
              </div>
              {!isEditing && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-slate-900 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className={`w-1.5 h-1.5 rounded-full ${item.accent === 'rose' ? 'bg-rose-500' : item.accent === 'blue' ? 'bg-sky-500' : 'bg-teal-500'}`} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{item.status}</span>
                </div>
              )}
            </div>

            <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 group-hover:text-primary transition-colors">{item.label}</p>

            {isEditing ? (
              <div className="mt-3 relative">
                <input
                  type={item.key === 'bp' ? 'text' : 'number'}
                  value={vitals[item.key]}
                  onChange={(event) => setVitals({ ...vitals, [item.key]: event.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border-2 border-primary/20 rounded-xl px-4 py-3 text-lg font-black focus:outline-none focus:border-primary transition-all"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 uppercase">{item.unit}</span>
              </div>
            ) : (
              <div className="mt-3 flex items-baseline gap-2">
                <h4 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{vitals[item.key]}</h4>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.unit}</span>
              </div>
            )}

            <div className="mt-6 flex h-10 items-end gap-1.5 px-1">
              {[38, 58, 46, 74, 62, 80, 55, 68].map((height, index) => (
                <div
                  key={`${item.key}-${height}-${index}`}
                  className={`flex-1 rounded-full transition-all duration-500 group-hover:opacity-100 ${
                    item.accent === 'rose' ? 'bg-rose-500/20 group-hover:bg-rose-500/40' : 
                    item.accent === 'blue' ? 'bg-sky-500/20 group-hover:bg-sky-500/40' : 
                    'bg-teal-500/20 group-hover:bg-teal-500/40'
                  }`}
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
