import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

export default function SOSButton() {
  const { apiFetch, currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState({ sosName: '', sosPhone: '', sosRelationship: '' });
  const [form, setForm] = useState({ sosName: '', sosPhone: '', sosRelationship: '' });
  const [userLocation, setUserLocation] = useState(null);
  const modalRef = useRef(null);

  useEffect(() => {
    if (!currentUser?.id) return;
    apiFetch('/api/profile')
      .then(r => r.json())
      .then(data => {
        const s = { sosName: data.sosName || '', sosPhone: data.sosPhone || '', sosRelationship: data.sosRelationship || '' };
        setProfile(s);
        setForm(s);
      })
      .catch(console.error);
  }, [currentUser?.id, apiFetch]);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => setUserLocation({ lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) }),
      () => { }
    );
  }, []);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!isOpen) return;
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        const btn = document.getElementById('sos-trigger-btn');
        if (!btn?.contains(e.target)) setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...profile, ...form })
      });
      if (res.ok) {
        setProfile(form);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCall = () => {
    if (profile.sosPhone) window.location.href = `tel:${profile.sosPhone}`;
  };

  const hasContact = profile.sosName || profile.sosPhone;

  return (
    <>
      {/* Inline header button */}
      <button
        id="sos-trigger-btn"
        onClick={() => setIsOpen(prev => !prev)}
        className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-black shadow-md shadow-red-500/30 transition-all duration-150 select-none shrink-0"
        title="Emergency SOS"
      >
        <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>emergency</span>
        SOS
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-end pt-20 pr-6 bg-black/40 backdrop-blur-sm" onClick={e => { if (e.target === e.currentTarget) setIsOpen(false); }}>
          <div
            ref={modalRef}
            className="bg-white dark:bg-slate-900 w-96 rounded-3xl shadow-2xl overflow-hidden"
            style={{ animation: 'slideDown 0.2s ease' }}
          >
            {/* Red Header */}
            <div className="bg-gradient-to-br from-red-600 to-red-800 p-5 text-white relative overflow-hidden">
              <div className="absolute -top-3 -right-3 w-20 h-20 bg-white/10 rounded-full" />
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-white" style={{ fontSize: '18px' }}>emergency</span>
                  </div>
                  <div>
                    <h3 className="font-black text-base leading-none">Emergency SOS</h3>
                    <p className="text-red-200 text-xs mt-0.5">CareAI Emergency Services</p>
                  </div>
                </div>
                <button onClick={() => { setIsOpen(false); setIsEditing(false); }} className="p-1.5 rounded-full hover:bg-white/20 transition-colors">
                  <span className="material-symbols-outlined text-white" style={{ fontSize: '18px' }}>close</span>
                </button>
              </div>
              {userLocation && (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-red-100 relative z-10">
                  <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>location_on</span>
                  <span>{userLocation.lat}, {userLocation.lng}</span>
                </div>
              )}
            </div>

            <div className="p-4 space-y-3">
              {/* Call 112 */}
              <a
                href="tel:112"
                className="w-full flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 rounded-2xl hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors group"
              >
                <div className="w-11 h-11 rounded-xl bg-red-600 flex items-center justify-center shrink-0 shadow-md shadow-red-500/30 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-white">local_hospital</span>
                </div>
                <div className="text-left flex-1">
                  <p className="font-black text-red-700 dark:text-red-400">Call 112</p>
                  <p className="text-xs text-red-500 dark:text-red-400/70">National Emergency Services</p>
                </div>
                <span className="material-symbols-outlined text-red-400">call</span>
              </a>

              {/* Emergency Contact */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Emergency Contact</p>
                  <button
                    onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                    disabled={isSaving}
                    className="text-xs font-bold text-primary hover:opacity-70 transition-opacity flex items-center gap-1"
                  >
                    {isSaving && <span className="material-symbols-outlined text-xs animate-spin">refresh</span>}
                    {isEditing ? 'Save' : 'Edit'}
                  </button>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    {[
                      { key: 'sosName', placeholder: 'Contact name', type: 'text' },
                      { key: 'sosPhone', placeholder: 'Phone number e.g. +91 98000 12345', type: 'tel' },
                      { key: 'sosRelationship', placeholder: 'Relationship e.g. Spouse, Parent', type: 'text' },
                    ].map(({ key, placeholder, type }) => (
                      <input
                        key={key}
                        type={type}
                        placeholder={placeholder}
                        value={form[key]}
                        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    ))}
                    <div className="flex gap-2 mt-1">
                      <button onClick={() => setIsEditing(false)} className="flex-1 py-2 text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-700 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
                      <button onClick={handleSave} disabled={isSaving} className="flex-1 py-2 text-xs font-bold text-white bg-primary rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60">
                        {isSaving ? 'Saving...' : 'Save Contact'}
                      </button>
                    </div>
                  </div>
                ) : hasContact ? (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-xl text-slate-900 dark:text-white truncate tracking-tight">{profile.sosName}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                          {profile.sosRelationship || 'Contact'}
                        </span>
                        <p className="text-xs font-bold text-slate-500 truncate">{profile.sosPhone}</p>
                      </div>
                    </div>
                    {profile.sosPhone && (
                      <button onClick={handleCall} className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center hover:bg-emerald-600 transition-colors shrink-0 shadow-sm">
                        <span className="material-symbols-outlined text-white" style={{ fontSize: '18px' }}>call</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-3">
                    <span className="material-symbols-outlined text-slate-300 text-3xl block mb-1">contact_phone</span>
                    <p className="text-xs text-slate-400 mb-2">No emergency contact saved</p>
                    <button onClick={() => setIsEditing(true)} className="text-xs font-bold text-primary hover:underline">
                      + Add contact
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}
