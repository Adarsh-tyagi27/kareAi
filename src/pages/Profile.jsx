import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const DEFAULT_MEDICAL_PROFILE = {
  bloodType: 'Not set',
  allergies: 'Not set',
  chronic: 'Not set',
  emergencyContact: 'Not set'
};

export default function Profile() {
  const { currentUser, updateCurrentUser, logout, apiFetch } = useAuth();
  const [profile, setProfile] = useState(DEFAULT_MEDICAL_PROFILE);
  const [medicalForm, setMedicalForm] = useState(DEFAULT_MEDICAL_PROFILE);
  const [accountForm, setAccountForm] = useState({
    name: '',
    email: '',
    phone: '',
    emergencyContact: '',
    address: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    setAccountForm({
      name: currentUser?.name || '',
      email: currentUser?.email || '',
      phone: currentUser?.phone || '',
      emergencyContact: currentUser?.emergencyContact || '',
      address: currentUser?.address || ''
    });
  }, [currentUser]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!currentUser?.id) {
        return;
      }

      try {
        const response = await apiFetch('/api/profile');
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Unable to load profile details.');
        }

        const nextMedicalProfile = {
          ...DEFAULT_MEDICAL_PROFILE,
          ...data
        };

        setProfile(nextMedicalProfile);
        setMedicalForm(nextMedicalProfile);
      } catch (error) {
        console.error('Error fetching profile', error);
        setProfile(DEFAULT_MEDICAL_PROFILE);
        setMedicalForm(DEFAULT_MEDICAL_PROFILE);
        setErrorMessage('Medical details are unavailable right now. You can still update your account information.');
      }
    };

    fetchProfile();
  }, [currentUser?.id, apiFetch]);

  const membershipLine = useMemo(() => {
    return `Patient ID: #${currentUser?.patientId || 'CA-00000'} • Member since ${currentUser?.memberSince || 'Unknown'}`;
  }, [currentUser]);

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const accountResult = await updateCurrentUser(accountForm);

      if (!accountResult.ok) {
        throw new Error(accountResult.error || 'Unable to save account details.');
      }

      try {
        const response = await apiFetch('/api/profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...medicalForm,
            emergencyContact: accountForm.emergencyContact || 'Not set'
          })
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to save medical details.');
        }

        setProfile({
          ...medicalForm,
          emergencyContact: accountForm.emergencyContact || 'Not set'
        });
        setStatusMessage('Profile updated successfully.');
      } catch (medicalError) {
        console.error(medicalError);
        setProfile({
          ...medicalForm,
          emergencyContact: accountForm.emergencyContact || 'Not set'
        });
        setStatusMessage('Account details were updated. Medical details could not be saved to the server.');
      }

      setIsEditing(false);
    } catch (error) {
      console.error(error);
      setErrorMessage(error.message || 'Unable to save profile changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditToggle = () => {
    if (isEditing) {
      setMedicalForm(profile);
      setAccountForm({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        phone: currentUser?.phone || '',
        emergencyContact: currentUser?.emergencyContact || '',
        address: currentUser?.address || ''
      });
      setStatusMessage('');
      setErrorMessage('');
    }

    setIsEditing(!isEditing);
  };

  const handleDownloadData = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            account: currentUser,
            medical: profile
          },
          null,
          2
        )
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'careai-profile.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 space-y-8">
      
      {/* Profile Header */}
      <section className="surface-card p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="flex flex-col md:flex-row gap-8 items-start md:items-center relative z-10">
          <div className="relative group">
            <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-primary text-4xl font-black text-white shadow-2xl shadow-primary/20 transform group-hover:scale-105 transition-transform duration-300">
              {currentUser?.avatarInitials}
            </div>
            <button className="absolute -bottom-2 -right-2 p-2.5 bg-white dark:bg-slate-800 text-primary rounded-xl shadow-xl border-2 border-slate-50 dark:border-slate-900 hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-sm font-bold">photo_camera</span>
            </button>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{currentUser?.name}</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-medium">{currentUser?.email}</p>
                <div className="flex items-center gap-3 mt-3">
                   <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest">{currentUser?.role || 'Patient'}</span>
                   <p className="text-[11px] text-slate-400 font-bold flex items-center gap-2">{membershipLine}</p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button 
                  onClick={handleEditToggle} 
                  className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all shadow-sm ${isEditing ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'}`}
                >
                  {isEditing ? 'Cancel Edit' : 'Edit Profile'}
                </button>
                <button 
                  onClick={handleDownloadData} 
                  className="px-6 py-2.5 border-2 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs font-black transition-all text-slate-600 dark:text-slate-400"
                >
                  Download Info
                </button>
              </div>
            </div>
            
            <div className="flex gap-8 mt-10 overflow-x-auto pb-1 scrollbar-hide">
              <button className="text-xs font-black border-b-4 border-primary pb-3 text-primary uppercase tracking-[0.15em] shrink-0">Personal</button>
              <button className="text-xs font-bold text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 pb-3 uppercase tracking-[0.15em] shrink-0 transition-colors">Medical History</button>
              <button className="text-xs font-bold text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 pb-3 uppercase tracking-[0.15em] shrink-0 transition-colors">Insurance</button>
              <button className="text-xs font-bold text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 pb-3 uppercase tracking-[0.15em] shrink-0 transition-colors">Security</button>
            </div>
          </div>
        </div>
      </section>

      {/* Alerts */}
      {errorMessage && (
        <div className="rounded-2xl border-2 border-amber-200/50 bg-amber-50/50 dark:bg-amber-900/10 px-5 py-4 text-sm text-amber-700 dark:text-amber-300 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-lg">warning</span>
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}
      {statusMessage && (
        <div className="rounded-2xl border-2 border-emerald-200/50 bg-emerald-50/50 dark:bg-emerald-900/10 px-5 py-4 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-lg">check_circle</span>
          <span className="font-medium">{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Account Overview */}
          <div className="surface-card p-6 sm:p-10 relative group">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold flex items-center gap-3 text-slate-900 dark:text-white">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <span className="material-symbols-outlined text-primary text-2xl">fingerprint</span>
                </div>
                Identity Details
              </h3>
              {isEditing && (
                <button 
                  onClick={handleSave} 
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-primary text-white hover:bg-primary-strong rounded-xl text-xs font-black transition-all shadow-xl shadow-primary/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSaving && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                  Save Changes
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { label: 'Full Name', field: 'name', type: 'text', icon: 'person' },
                { label: 'Email Address', field: 'email', type: 'email', icon: 'alternate_email' },
                { label: 'Contact Number', field: 'phone', type: 'tel', icon: 'call' },
                { label: 'Emergency Contact', field: 'emergencyContact', type: 'text', icon: 'contact_emergency' },
                { label: 'Residential Address', field: 'address', type: 'text', icon: 'location_on', full: true }
              ].map((item) => (
                <div key={item.field} className={`p-5 rounded-2xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40 transition-all hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm ${item.full ? 'sm:col-span-2' : ''}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">{item.icon}</span>
                    <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400">{item.label}</p>
                  </div>
                  {isEditing ? (
                    <input
                      className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 py-1 text-sm font-bold outline-none focus:border-primary transition-colors text-slate-900 dark:text-white"
                      type={item.type}
                      value={accountForm[item.field]}
                      onChange={(event) => setAccountForm((current) => ({ ...current, [item.field]: event.target.value }))}
                    />
                  ) : (
                    <p className="text-[15px] font-bold text-slate-900 dark:text-white truncate">{accountForm[item.field] || 'Not configured'}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Medical Highlights */}
          <div className="surface-card p-6 sm:p-10">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold flex items-center gap-3 text-slate-900 dark:text-white">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <span className="material-symbols-outlined text-accent text-2xl">clinical_notes</span>
                </div>
                Clinical Highlights
              </h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {[
                { label: 'Blood Type', field: 'bloodType', icon: 'water_drop', color: 'rose', value: profile.bloodType },
                { label: 'Allergies', field: 'allergies', icon: 'warning', color: 'amber', value: profile.allergies },
                { label: 'Chronic Conditions', field: 'chronic', icon: 'vital_signs', color: 'indigo', value: profile.chronic }
              ].map((item) => (
                <div key={item.field} className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 hover:border-primary/20 transition-all group">
                  <div className={`mb-4 flex items-center justify-between`}>
                    <span className={`material-symbols-outlined text-2xl ${item.color === 'rose' ? 'text-rose-500' : item.color === 'amber' ? 'text-amber-500' : 'text-indigo-500'}`}>{item.icon}</span>
                    {item.value === 'Not set' && <span className={`w-2 h-2 rounded-full animate-pulse ${item.color === 'rose' ? 'bg-rose-400' : item.color === 'amber' ? 'bg-amber-400' : 'bg-indigo-400'}`}></span>}
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">{item.label}</p>
                  {isEditing ? (
                    <input 
                      type="text" 
                      className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 py-1 text-sm font-bold outline-none focus:border-primary transition-colors text-slate-900 dark:text-white" 
                      value={medicalForm[item.field] || ''}
                      onChange={(e) => setMedicalForm({...medicalForm, [item.field]: e.target.value})}
                    />
                  ) : (
                    <p className={`text-lg font-black tracking-tight ${item.value === 'Not set' ? 'text-slate-300 dark:text-slate-700' : 'text-slate-900 dark:text-white'}`}>{item.value}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Insurance Card */}
          <div className="surface-card p-6 sm:p-10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl translate-x-1/4 -translate-y-1/4 pointer-events-none group-hover:bg-primary/10 transition-colors" />
            <h3 className="text-xl font-bold mb-8 flex items-center gap-3 text-slate-900 dark:text-white">
              <div className="p-2 bg-indigo-500/10 rounded-lg">
                <span className="material-symbols-outlined text-indigo-500 text-2xl">verified_user</span>
              </div>
              Digital Insurance Vault
            </h3>
            
            <div className="relative z-10 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-8 rounded-[32px] text-white shadow-2xl shadow-indigo-500/20 group-hover:scale-[1.01] transition-transform duration-500">
               <div className="flex justify-between items-start mb-12">
                 <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-1">Provider</p>
                   <p className="text-2xl font-black tracking-tight">Blue Shield Global Premium</p>
                 </div>
                 <div className="p-3 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20">
                   <span className="material-symbols-outlined text-3xl">contactless</span>
                 </div>
               </div>
               
               <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
                 <div className="space-y-6">
                   <div>
                     <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-1">Policy Number</p>
                     <p className="text-lg font-mono font-bold tracking-[0.15em]">BSG-7749221-X-PRM</p>
                   </div>
                   <div>
                     <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-1">Holder</p>
                     <p className="font-bold">{currentUser?.name}</p>
                   </div>
                 </div>
                 <div className="text-right">
                    <div className="px-4 py-2 bg-emerald-500/20 backdrop-blur-md rounded-xl border border-emerald-500/30 inline-flex items-center gap-2">
                       <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                       <span className="text-[10px] font-black uppercase tracking-widest">Active Coverage</span>
                    </div>
                 </div>
               </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-8">
          
          {/* Security & Access */}
          <div className="surface-card p-6 sm:p-8">
            <h3 className="text-lg font-bold mb-6 text-slate-900 dark:text-white flex items-center gap-2">
               <span className="material-symbols-outlined text-primary">security</span>
               Security Center
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                    <span className="material-symbols-outlined text-emerald-600 text-sm">enhanced_encryption</span>
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">2FA Secure</span>
                </div>
                <span className="text-[10px] font-black text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 px-2.5 py-1 rounded-lg">ACTIVE</span>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 opacity-60">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg">
                    <span className="material-symbols-outlined text-slate-500 text-sm">fingerprint</span>
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Biometrics</span>
                </div>
                <span className="text-[10px] font-black text-slate-400 bg-slate-200 dark:bg-slate-700 px-2.5 py-1 rounded-lg">DISABLED</span>
              </div>
              
              <button className="w-full py-4 text-xs font-black text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all uppercase tracking-widest mt-4">
                Update Password
              </button>
            </div>
          </div>

          {/* Privacy Tip */}
          <div className="bg-primary/10 dark:bg-primary/20 p-8 rounded-[32px] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
            <div className="flex gap-4 items-start relative z-10">
              <div className="p-3 bg-primary rounded-2xl text-white shadow-xl shadow-primary/30">
                <span className="material-symbols-outlined text-xl">verified</span>
              </div>
              <div>
                <p className="text-sm font-black text-primary dark:text-white uppercase tracking-widest">Privacy Shield</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed font-medium">
                  "Your data is protected by end-to-end encryption. Only verified physicians can request temporary access to your medical history."
                </p>
                <button className="text-primary text-[10px] font-black uppercase mt-5 hover:underline flex items-center gap-2">
                  Privacy Policy
                  <span className="material-symbols-outlined text-xs">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>

          {/* Logout Action */}
          <button 
            onClick={logout}
            className="w-full py-4 bg-rose-50 dark:bg-rose-900/10 text-rose-600 font-black rounded-2xl border-2 border-rose-100 dark:border-rose-900/30 hover:bg-rose-100 dark:hover:bg-rose-900/20 transition-all flex items-center justify-center gap-3 text-xs uppercase tracking-[0.2em]"
          >
            <span className="material-symbols-outlined">logout</span>
            Sign Out Securely
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="mt-20 p-10 bg-rose-50/30 dark:bg-rose-900/5 rounded-[40px] border-2 border-rose-100/50 dark:border-rose-900/20 flex flex-col md:flex-row items-center justify-between gap-8">
        <div>
          <h4 className="text-2xl font-black text-rose-600 tracking-tight">Danger Zone</h4>
          <p className="text-sm text-slate-500 font-medium mt-1">Permanently erase your clinical records and deactivate this patient account.</p>
        </div>
        <button className="px-10 py-4 bg-white dark:bg-slate-900 border-2 border-rose-200 dark:border-rose-900/30 text-rose-600 font-black rounded-2xl hover:bg-rose-600 hover:text-white transition-all shadow-xl shadow-rose-500/5 text-xs uppercase tracking-widest">
          Delete Identity
        </button>
      </div>
    </div>
  );
}
