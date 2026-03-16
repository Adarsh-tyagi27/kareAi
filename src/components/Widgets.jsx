import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Widgets({ profile = {} }) {
  const { apiFetch } = useAuth();
  
  const [medTaken, setMedTaken] = useState(profile.medicationTaken === 1);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [medData, setMedData] = useState({
    name: profile.medicationName || 'Aspirin 81mg',
    time: profile.medicationTime || '10:00 AM'
  });

  useEffect(() => {
    setMedTaken(profile.medicationTaken === 1);
    setMedData({
      name: profile.medicationName || 'Aspirin 81mg',
      time: profile.medicationTime || '10:00 AM'
    });
  }, [profile]);

  const toggleTaken = async () => {
    const newValue = !medTaken;
    setMedTaken(newValue);
    
    // Fire and forget save for checkbox
    try {
      await apiFetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...profile,
          medicationTaken: newValue ? 1 : 0
        })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveMedication = async () => {
    setIsSaving(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...profile,
          medicationName: medData.name,
          medicationTime: medData.time
        })
      });
      if (res.ok) {
        setIsEditing(false);
      } else {
        alert("Failed to save medication.");
      }
    } catch (err) {
      console.error(err);
      alert("Error saving medication.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="glass-card rounded-3xl p-6 shadow-sm border-l-4 border-primary">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">Medication Reminder</h4>
          <button 
            disabled={isSaving}
            onClick={() => isEditing ? handleSaveMedication() : setIsEditing(true)}
            className="text-xs font-bold text-primary hover:text-primary/70 transition-colors flex items-center gap-1"
          >
            {isSaving ? <span className="material-symbols-outlined text-xs animate-spin">refresh</span> : null}
            {isEditing ? 'Save' : 'Edit'}
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0">
            <span className="material-symbols-outlined">medication</span>
          </div>
          <div className="flex-1">
            {isEditing ? (
              <div className="space-y-2 w-full">
                <input 
                  type="text" 
                  placeholder="Medication name"
                  value={medData.name} 
                  onChange={(e) => setMedData({ ...medData, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-primary"
                />
                <input 
                  type="text" 
                  placeholder="e.g. 10:00 AM"
                  value={medData.time} 
                  onChange={(e) => setMedData({ ...medData, time: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            ) : (
              <>
                <h4 className="font-bold text-sm truncate">{medData.name || 'Set your medication'}</h4>
                <p className="text-xs text-slate-500">{medData.time || 'Tap Edit to set time'}</p>
              </>
            )}
          </div>
          {!isEditing && (
            <button 
              onClick={toggleTaken}
              className={`w-8 h-8 shrink-0 rounded-full border-2 flex items-center justify-center group transition-all ${
                medTaken 
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/30' 
                  : 'border-slate-200 dark:border-slate-700 hover:bg-primary hover:border-primary'
              }`}
            >
              <span className={`material-symbols-outlined text-lg transition-opacity ${medTaken ? 'opacity-100 text-white' : 'opacity-0 group-hover:opacity-100 text-white'}`}>check</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-primary/5 dark:bg-primary/20 rounded-3xl p-8">
        <span className="material-symbols-outlined text-primary mb-4">tips_and_updates</span>
        <h4 className="font-bold mb-2">Did you know?</h4>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Walking for just 30 minutes a day can significantly reduce the risk of cardiovascular diseases.</p>
        <button 
          onClick={() => alert("Opening full health article: 'The Benefits of Walking Daily'")}
          className="mt-4 text-xs font-bold text-primary flex items-center gap-1 hover:underline"
        >
          Read more health tips <span className="material-symbols-outlined text-xs">arrow_forward</span>
        </button>
      </div>
    </>
  );
}
