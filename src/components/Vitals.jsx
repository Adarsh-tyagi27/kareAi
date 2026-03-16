import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Vitals({ profile = {} }) {
  const { apiFetch } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [vitals, setVitals] = useState({
    bp: profile.vitalsBp || '120/80',
    hr: profile.vitalsHr || 72,
    spo2: profile.vitalsSpo2 || 98
  });

  useEffect(() => {
    setVitals({
      bp: profile.vitalsBp || '120/80',
      hr: profile.vitalsHr || 72,
      spo2: profile.vitalsSpo2 || 98
    });
  }, [profile]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...profile,
          vitalsBp: vitals.bp,
          vitalsHr: parseInt(vitals.hr, 10) || 72,
          vitalsSpo2: parseInt(vitals.spo2, 10) || 98
        })
      });
      if (res.ok) {
        setIsEditing(false);
        // Dispatch an event so the Dashboard can optionally refresh, but optimistic local state is fine.
      } else {
        alert("Failed to save vitals.");
      }
    } catch (err) {
      console.error(err);
      alert("Error saving vitals.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold">Key Vitals</h3>
        <button 
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          disabled={isSaving}
          className="text-sm font-semibold text-primary bg-primary/10 px-4 py-2 rounded-full hover:bg-primary/20 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          {isSaving ? (
            <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
          ) : (
            <span className="material-symbols-outlined text-sm">{isEditing ? 'check' : 'edit'}</span>
          )}
          {isEditing ? 'Save Vitals' : 'Edit Vitals'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Blood Pressure */}
        <div className="glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-lg">
              <span className="material-symbols-outlined">blood_pressure</span>
            </div>
            {!isEditing && <span className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">Normal</span>}
          </div>
          <div className="mb-4">
            <p className="text-slate-500 text-sm font-medium">Blood Pressure</p>
            {isEditing ? (
              <input 
                type="text" 
                value={vitals.bp} 
                onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                className="w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xl font-extrabold focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
              />
            ) : (
              <h4 className="text-2xl font-extrabold">{vitals.bp} <span className="text-sm font-normal text-slate-400">mmHg</span></h4>
            )}
          </div>
          <div className="h-12 bg-gradient-to-t from-red-500/10 to-transparent rounded-lg flex items-end gap-1 px-1">
            <div className="flex-1 bg-red-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-2/3 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-1/3 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-1/2 rounded-t-sm"></div>
          </div>
        </div>

        {/* Heart Rate */}
        <div className="glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-lg">
              <span className="material-symbols-outlined">favorite</span>
            </div>
            {!isEditing && <span className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">Optimal</span>}
          </div>
          <div className="mb-4">
            <p className="text-slate-500 text-sm font-medium">Heart Rate</p>
            {isEditing ? (
              <input 
                type="number" 
                value={vitals.hr} 
                onChange={(e) => setVitals({ ...vitals, hr: e.target.value })}
                className="w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xl font-extrabold focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
              />
            ) : (
              <h4 className="text-2xl font-extrabold">{vitals.hr} <span className="text-sm font-normal text-slate-400">bpm</span></h4>
            )}
          </div>
          <div className="h-12 bg-gradient-to-t from-blue-500/10 to-transparent rounded-lg flex items-end gap-1 px-1">
            <div className="flex-1 bg-blue-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-2/3 rounded-t-sm"></div>
          </div>
        </div>

        {/* SpO2 */}
        <div className="glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-teal-50 dark:bg-teal-900/20 text-teal-500 rounded-lg">
              <span className="material-symbols-outlined">air</span>
            </div>
            {!isEditing && <span className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">Normal</span>}
          </div>
          <div className="mb-4">
            <p className="text-slate-500 text-sm font-medium">Oxygen Level</p>
            {isEditing ? (
              <input 
                type="number" 
                value={vitals.spo2} 
                onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
                className="w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xl font-extrabold focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
              />
            ) : (
              <h4 className="text-2xl font-extrabold">{vitals.spo2} <span className="text-sm font-normal text-slate-400">%</span></h4>
            )}
          </div>
          <div className="h-12 bg-gradient-to-t from-teal-500/10 to-transparent rounded-lg flex items-end gap-1 px-1">
            <div className="flex-1 bg-teal-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-2/3 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-3/4 rounded-t-sm"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
