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
    <div className="max-w-5xl mx-auto p-8">
      <section className="mb-10">
        <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
          <div className="relative">
            <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-primary text-4xl font-black text-white shadow-xl dark:border-slate-800">
              {currentUser?.avatarInitials}
            </div>
            <button className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full shadow-lg border-2 border-white dark:border-slate-900">
              <span className="material-symbols-outlined text-sm">photo_camera</span>
            </button>
          </div>
          <div className="flex-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{currentUser?.name}</h1>
                <p className="mt-2 text-slate-500 dark:text-slate-400">{currentUser?.email}</p>
                <p className="text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">{membershipLine}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={handleEditToggle} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-sm font-semibold transition-colors" type="button">
                  {isEditing ? 'Cancel Edit' : 'Edit Profile'}
                </button>
                <button onClick={handleDownloadData} className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-sm font-semibold transition-colors" type="button">
                  Download Data
                </button>
              </div>
            </div>
            <div className="flex gap-6 mt-6 overflow-x-auto pb-2">
              <a className="text-sm font-bold border-b-2 border-primary pb-2 text-primary dark:text-slate-100" href="#">Personal Details</a>
              <a className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 pb-2" href="#">Medical Records</a>
              <a className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 pb-2" href="#">Insurance & Billing</a>
              <a className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 pb-2" href="#">Privacy & Security</a>
            </div>
          </div>
        </div>
      </section>
      {errorMessage ? (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {errorMessage}
        </div>
      ) : null}
      {statusMessage ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {statusMessage}
        </div>
      ) : null}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-slate-100">
                <span className="material-symbols-outlined text-primary">badge</span>
                Account Overview
              </h3>
              {isEditing ? (
                <button onClick={handleSave} className="px-4 py-2 bg-primary text-white hover:bg-primary/90 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60" disabled={isSaving} type="button">
                  {isSaving ? 'Saving...' : 'Save Profile'}
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                ['Full Name', 'name', 'text'],
                ['Email', 'email', 'email'],
                ['Phone', 'phone', 'tel'],
                ['Emergency Contact', 'emergencyContact', 'text'],
                ['Address', 'address', 'text']
              ].map(([label, field, type]) => (
                <div key={field} className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
                  {isEditing ? (
                    <input
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
                      type={type}
                      value={accountForm[field]}
                      onChange={(event) => setAccountForm((current) => ({ ...current, [field]: event.target.value }))}
                    />
                  ) : (
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{accountForm[field] || 'Not set'}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">analytics</span>
                Medical History Highlights
              </h3>
              <div>
                <button onClick={handleEditToggle} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-sm font-semibold transition-colors" type="button">
                  {isEditing ? "Cancel" : "Edit Details"}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <div className="text-rose-500 mb-2">
                  <span className="material-symbols-outlined">water_drop</span>
                </div>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Blood Type</p>
                {isEditing ? (
                   <input 
                     type="text" 
                     className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded p-1 text-sm outline-none" 
                     value={medicalForm.bloodType || ''}
                     onChange={(e) => setMedicalForm({...medicalForm, bloodType: e.target.value})}
                   />
                ) : (
                  <p className="text-lg font-bold">{profile.bloodType}</p>
                )}
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <div className="text-amber-500 mb-2">
                  <span className="material-symbols-outlined">warning</span>
                </div>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Allergies</p>
                {isEditing ? (
                   <input 
                     type="text" 
                     className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded p-1 text-sm outline-none" 
                     value={medicalForm.allergies || ''}
                     onChange={(e) => setMedicalForm({...medicalForm, allergies: e.target.value})}
                   />
                ) : (
                  <p className="text-lg font-bold">{profile.allergies}</p>
                )}
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <div className="text-blue-500 mb-2">
                  <span className="material-symbols-outlined">vital_signs</span>
                </div>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Chronic</p>
                {isEditing ? (
                   <input 
                     type="text" 
                     className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded p-1 text-sm outline-none" 
                     value={medicalForm.chronic || ''}
                     onChange={(e) => setMedicalForm({...medicalForm, chronic: e.target.value})}
                   />
                ) : (
                  <p className="text-lg font-bold">{profile.chronic}</p>
                )}
              </div>
            </div>
          </div>
          {/* Insurance Information */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-slate-100">
                <span className="material-symbols-outlined text-primary">payments</span>
                Insurance Information
              </h3>
              <button className="text-primary text-sm font-bold flex items-center gap-1 dark:text-slate-100">
                <span className="material-symbols-outlined text-sm">add</span> Add New
              </button>
            </div>
            <div className="flex items-center gap-6 p-6 rounded-xl bg-gradient-to-br from-primary to-slate-800 text-white relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <span className="material-symbols-outlined text-8xl text-white">verified_user</span>
              </div>
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between w-full gap-4">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs opacity-70 uppercase font-bold tracking-widest text-white">Provider</p>
                    <p className="text-xl font-bold text-white">Blue Shield Global Premium</p>
                  </div>
                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <p className="text-xs opacity-70 uppercase font-bold tracking-widest text-white">Policy ID</p>
                      <p className="font-mono font-bold tracking-wider text-white">BSG-7749221-X</p>
                    </div>
                    <div>
                      <p className="text-xs opacity-70 uppercase font-bold tracking-widest text-white">Expiry</p>
                      <p className="font-bold tracking-wider text-white">12 / 2025</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white/20 backdrop-blur-md rounded-lg p-3 border border-white/30 self-start md:self-center">
                  <p className="text-[10px] uppercase font-bold opacity-80 mb-1 text-white">Status</p>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                    <span className="text-sm font-bold uppercase text-white">Active</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Notification Settings */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-slate-900 dark:text-slate-100">
              <span className="material-symbols-outlined text-primary">notifications_active</span>
              Notification Preferences
            </h3>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">Appointment Reminders</p>
                  <p className="text-sm text-slate-500">Get notified 24 hours before your visit</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input defaultChecked className="sr-only peer" type="checkbox"/>
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                </label>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">New Lab Results</p>
                  <p className="text-sm text-slate-500">Instant alert when doctors upload findings</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input defaultChecked className="sr-only peer" type="checkbox"/>
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                </label>
              </div>
              <div className="flex items-center justify-between opacity-60">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">Newsletter & Updates</p>
                  <p className="text-sm text-slate-500">Weekly health tips and CareAI news</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input className="sr-only peer" type="checkbox"/>
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-8">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Emergency Contacts</h3>
              <button className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md">
                <span className="material-symbols-outlined text-slate-400">more_horiz</span>
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-800 hover:border-primary/30 transition-colors">
                <div className="w-10 h-10 rounded-full bg-slate-200 bg-cover bg-center" title="Portrait of Sarah Johnson emergency contact" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuB_B7JXjztLbadGbkWJmL4O2u-OjdUukKp9GKi9V6RJhcfb5RPH_5Pb0Y9sAaRiEsYBT-Fh575YCXGt-uWuoRBQAKw30HZSf_Iy1gJPrgrwrrbflrVHRfbd-NMkbPRocdc5QMKKeYWmtDDjLPW2XZqW5FsBSV4pdnzLAIBnDYKKuMOZ3QWfYVWHW2zu8Q9N21no1qZvMfMmsq9rWkuz2jqUA6vB9gTAu6-BF926wxj6qzkxTuHClhYt-VzS8Mv8WUGbAJBjJY5_-Ot7')"}}></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">Primary Contact</p>
                  {isEditing ? (
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
                      type="text"
                      value={accountForm.emergencyContact || ''}
                      onChange={(event) => setAccountForm((current) => ({ ...current, emergencyContact: event.target.value }))}
                      placeholder="Name • Relationship • Phone"
                    />
                  ) : (
                    <p className="text-xs text-slate-500 font-medium">{accountForm.emergencyContact || currentUser?.emergencyContact || profile.emergencyContact || 'Not set'}</p>
                  )}
                </div>
                <button className="p-2 text-primary hover:bg-primary/10 rounded-full">
                  <span className="material-symbols-outlined text-lg">call</span>
                </button>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold mb-4 text-slate-900 dark:text-slate-100">Account Security</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary">lock_reset</span>
                  <span className="text-sm font-medium">Two-Factor Auth</span>
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 px-2 py-1 rounded">ON</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary">fingerprint</span>
                  <span className="text-sm font-medium">Biometric Login</span>
                </div>
                <span className="text-xs font-bold text-slate-400 bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">OFF</span>
              </div>
              <button className="w-full py-3 text-sm font-bold border-2 border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors mt-2 text-slate-900 dark:text-slate-100">
                Change Password
              </button>
              <button className="w-full py-3 text-sm font-bold border-2 border-primary/20 text-primary hover:bg-primary/5 rounded-lg transition-colors" onClick={logout} type="button">
                Log Out
              </button>
            </div>
          </div>
          <div className="bg-primary/5 dark:bg-primary/10 p-6 rounded-xl border border-primary/10">
            <div className="flex gap-3 items-start">
              <div className="p-2 bg-primary rounded-lg text-white">
                <span className="material-symbols-outlined text-sm text-white">auto_awesome</span>
              </div>
              <div>
                <p className="text-sm font-bold text-primary dark:text-slate-200">AI Privacy Tip</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  "Your medical data is encrypted with AES-256. Only you and your authorized physicians can decrypt this information."
                </p>
                <button className="text-primary text-[10px] font-bold uppercase mt-2 hover:underline dark:text-slate-200">Manage Permissions</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-12 p-8 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h4 className="text-lg font-bold text-rose-600">Danger Zone</h4>
          <p className="text-sm text-slate-500">Permanently delete your account and all health records</p>
        </div>
        <button className="px-6 py-3 border-2 border-rose-200 dark:border-rose-900/30 text-rose-600 font-bold rounded-xl hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors">
          Delete Account
        </button>
      </div>
    </div>
  );
}
