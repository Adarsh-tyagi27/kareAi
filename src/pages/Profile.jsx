import { useState, useEffect } from 'react';

export default function Profile() {
  const [profile, setProfile] = useState({
    bloodType: 'Loading...',
    allergies: 'Loading...',
    chronic: 'Loading...'
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(profile);

  useEffect(() => {
    fetch(`http://${window.location.hostname}:3001/api/profile`)
      .then(res => res.json())
      .then(data => {
        setProfile(data);
        setEditForm(data);
      })
      .catch(err => console.error("Error fetching profile", err));
  }, []);

  const handleSave = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:3001/api/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editForm)
      });
      if (response.ok) {
        setProfile(editForm);
        setIsEditing(false);
      } else {
        alert("Failed to save profile");
      }
    } catch (err) {
      console.error(err);
      alert("Error saving profile");
    }
  };

  const handleEditToggle = () => {
    if (isEditing) {
      setEditForm(profile); // Cancel edits
    }
    setIsEditing(!isEditing);
  };

  return (
    <div className="max-w-5xl mx-auto p-8">
      {/* Profile Header Section */}
      <section className="mb-10">
        <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
          <div className="relative">
            <div className="w-32 h-32 rounded-full border-4 border-white dark:border-slate-800 shadow-xl bg-cover bg-center" title="Alex Johnson profile picture close up" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuANcazMCCaRi4Tt0gHhFIRGGJHRsLJ9JeHx22-80jvKQ-fqYa4aVLvhyAv3NQ5XyYo9S2tvmjFDNmISnI_rYwTwZScdfLbeNAKzcvL8baXhMOnZSSwGG06jchHN24s7YzowPiUkeKUmcXDZltCMBJ81HX66zSv9Y6xtHGdnrVZ1CrBui2q2WBjZ4b9bckFT984Heip1_YRUF7suHnIXbehnUSRX55q5xjG6VF4c-SoeixE79iuQxPAWMfohk80oIc9gqp6AjkozmYAI')"}}></div>
            <button className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full shadow-lg border-2 border-white dark:border-slate-900">
              <span className="material-symbols-outlined text-sm">photo_camera</span>
            </button>
          </div>
          <div className="flex-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Alex Johnson</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                  Patient ID: <span className="font-mono font-bold text-primary dark:text-primary/80">#CA-99281</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                  Member since Jan 2021
                </p>
              </div>
              <div className="flex gap-2">
                <button className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-sm font-semibold transition-colors">Edit Profile</button>
                <button className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-sm font-semibold transition-colors">Download Data</button>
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Medical Highlights */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">analytics</span>
                Medical History Highlights
              </h3>
              <div>
                {isEditing ? (
                  <button onClick={handleSave} className="px-4 py-2 bg-primary text-white hover:bg-primary/90 rounded-lg text-sm font-semibold transition-colors mr-2">
                    Save Details
                  </button>
                ) : null}
                <button onClick={handleEditToggle} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-sm font-semibold transition-colors">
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
                     value={editForm.bloodType || ''}
                     onChange={(e) => setEditForm({...editForm, bloodType: e.target.value})}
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
                     value={editForm.allergies || ''}
                     onChange={(e) => setEditForm({...editForm, allergies: e.target.value})}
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
                     value={editForm.chronic || ''}
                     onChange={(e) => setEditForm({...editForm, chronic: e.target.value})}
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
        {/* Right Column: Security & Contacts */}
        <div className="space-y-8">
          {/* Emergency Contacts */}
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
                  <p className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">Sarah Johnson</p>
                  <p className="text-xs text-slate-500 font-medium">Spouse • (555) 123-4567</p>
                </div>
                <button className="p-2 text-primary hover:bg-primary/10 rounded-full">
                  <span className="material-symbols-outlined text-lg">call</span>
                </button>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-800 hover:border-primary/30 transition-colors">
                <div className="w-10 h-10 rounded-full bg-slate-200 bg-cover bg-center" title="Portrait of Michael Chen emergency contact" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuBXWCZWC4n4r9PZTUnKz598QhouLQUe6tR6e0geibkI0yyCDTUJJGKJYsgXUPKe8Ekpuh-qqJoDfFN8egu142zSjq0f9p_lM3dcEllOopYGyf7dntYfx278Z83ar-aqRDWthBNoUI8hU52RV2HcnHS7rW-JvaaTyGXWFXKcfFULVlGSpB0f2SPUeDvWyP9T_fKKEq03RW5-7afunrKCDZZdSIUXddD0lHb2jFfqobeyCquythJAFmawQP8TeOA5kCpkowTkIlCI8kUg')"}}></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">Michael Chen</p>
                  <p className="text-xs text-slate-500 font-medium">Brother • (555) 987-6543</p>
                </div>
                <button className="p-2 text-primary hover:bg-primary/10 rounded-full">
                  <span className="material-symbols-outlined text-lg">call</span>
                </button>
              </div>
            </div>
          </div>
          {/* Security Section */}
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
            </div>
          </div>
          {/* AI Assistant Tips */}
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
      {/* Danger Zone */}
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
