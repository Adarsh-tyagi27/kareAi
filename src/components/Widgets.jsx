import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Widgets({ profile = {} }) {
  const { apiFetch } = useAuth();
  const [medTaken, setMedTaken] = useState(profile.medicationTaken === 1);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [medData, setMedData] = useState({
    name: profile.medicationName || 'Aspirin 81mg',
    time: profile.medicationTime || '10:00 AM',
  });

  useEffect(() => {
    setMedTaken(profile.medicationTaken === 1);
    setMedData({
      name: profile.medicationName || 'Aspirin 81mg',
      time: profile.medicationTime || '10:00 AM',
    });
  }, [profile]);

  const toggleTaken = async () => {
    const newValue = !medTaken;
    setMedTaken(newValue);

    try {
      await apiFetch('/api/profile', {
        method: 'POST',
        body: JSON.stringify({
          ...profile,
          medicationTaken: newValue ? 1 : 0,
        }),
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
        body: JSON.stringify({
          ...profile,
          medicationName: medData.name,
          medicationTime: medData.time,
        }),
      });
      if (res.ok) {
        setIsEditing(false);
      } else {
        alert('Failed to save medication.');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving medication.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="surface-card p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="section-eyebrow">Reminders</p>
            <h4 className="mt-2 font-display text-xl font-bold text-slate-950">Medication tracker</h4>
          </div>
          <button
            disabled={isSaving}
            onClick={() => (isEditing ? handleSaveMedication() : setIsEditing(true))}
            className="secondary-button px-4 py-2 text-xs"
            type="button"
          >
            {isSaving ? <span className="material-symbols-outlined animate-spin text-[16px]">refresh</span> : null}
            {isEditing ? 'Save' : 'Edit'}
          </button>
        </div>

        <div className="mt-6 flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <span className="material-symbols-outlined">medication</span>
          </div>
          <div className="min-w-0 flex-1">
            {isEditing ? (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Medication name"
                  value={medData.name}
                  onChange={(event) => setMedData({ ...medData, name: event.target.value })}
                  className="field-input"
                />
                <input
                  type="text"
                  placeholder="e.g. 10:00 AM"
                  value={medData.time}
                  onChange={(event) => setMedData({ ...medData, time: event.target.value })}
                  className="field-input"
                />
              </div>
            ) : (
              <>
                <h4 className="font-semibold text-slate-950">{medData.name || 'Set your medication'}</h4>
                <p className="mt-1 text-sm text-slate-500">{medData.time || 'Tap edit to set a time'}</p>
              </>
            )}
          </div>
          {!isEditing ? (
            <button
              onClick={toggleTaken}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition ${
                medTaken
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-slate-200 bg-white text-slate-300 hover:border-primary hover:bg-primary hover:text-white'
              }`}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">check</span>
            </button>
          ) : null}
        </div>
      </section>

      <section className="surface-card p-6">
        <p className="section-eyebrow">Wellness cue</p>
        <h4 className="mt-2 font-display text-xl font-bold text-slate-950">Daily habit reminder</h4>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Walking for 30 minutes a day can reduce cardiovascular risk and improve long-term resilience.
        </p>
        <button
          onClick={() => alert("Opening full health article: 'The Benefits of Walking Daily'")}
          className="secondary-button mt-5"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          Read health tip
        </button>
      </section>
    </div>
  );
}
