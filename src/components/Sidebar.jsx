import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { currentUser, logout } = useAuth();

  const navItems = [
    { to: '/', icon: 'grid_view', label: 'Dashboard' },
    { to: '/diagnosis', icon: 'ecg_heart', label: 'Symptom AI' },
    { to: '/labs', icon: 'biotech', label: 'Lab Reports' },
    { to: '/appointments', icon: 'event_available', label: 'Bookings' },
    { to: '/nearby', icon: 'location_on', label: 'Clinics' },
    { to: '/trends', icon: 'monitoring', label: 'Analytics' },
    { to: '/chat', icon: 'forum', label: 'Care Bot' },
    { to: '/profile', icon: 'manage_accounts', label: 'Profile' },
  ];

  if (currentUser?.role === 'admin') {
    navItems.push({ to: '/admin', icon: 'terminal', label: 'System' });
  }

  const mobileItems = navItems.filter((item) => ['/', '/diagnosis', '/labs', '/appointments', '/profile'].includes(item.to));

  return (
    <>
      <aside className="shell-panel sticky top-4 hidden h-[calc(100vh-2rem)] w-72 shrink-0 rounded-[32px] p-5 lg:flex lg:flex-col bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl border-slate-50 dark:border-slate-800 shadow-sm">
        <div className="p-4 rounded-[24px] bg-primary/5 dark:bg-primary/10 relative overflow-hidden group mb-6">
          <div className="flex items-center gap-4 relative z-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white dark:bg-slate-900 text-primary shadow-sm border border-slate-50 dark:border-slate-800">
              <span className="material-symbols-outlined !text-2xl">health_and_safety</span>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary leading-none">CareAI</p>
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tighter mt-1 leading-none">Pulse</h2>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto scrollbar-hide">
          <p className="px-4 text-[9px] font-black uppercase tracking-[0.2em] text-slate-300 mb-4">Command</p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-4 rounded-2xl px-5 py-3 text-xs font-black uppercase tracking-widest transition-all duration-300 group ${
                  isActive
                    ? 'bg-primary text-white shadow-md shadow-primary/20 scale-[1.02]'
                    : 'text-slate-400 hover:bg-slate-50/80 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <span className={`material-symbols-outlined text-[20px] transition-transform group-hover:scale-110 ${item.to === '/chat' ? 'animate-pulse text-primary' : ''}`}>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="mt-auto pt-6 border-t border-slate-50 dark:border-slate-800">
          <div className="bg-slate-50/30 dark:bg-slate-800/30 p-5 rounded-[24px] group">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 text-primary flex items-center justify-center font-black text-xs shadow-sm border border-slate-50 dark:border-slate-600">
                 {currentUser?.avatarInitials || 'CA'}
               </div>
               <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white truncate uppercase tracking-tighter">{currentUser?.name || 'CareAI User'}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{currentUser?.role || 'Patient'}</p>
               </div>
            </div>
            <button
              onClick={logout}
              className="mt-4 w-full py-3 bg-white dark:bg-slate-800 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-slate-100 dark:border-slate-700"
              type="button"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm lg:hidden">
         <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-[32px] p-2 flex items-center justify-between shadow-2xl border border-slate-100 dark:border-slate-800">
            {mobileItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center rounded-2xl w-14 h-14 transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-lg shadow-primary/10'
                      : 'text-slate-400 hover:bg-slate-50'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              </NavLink>
            ))}
         </div>
      </nav>
    </>
  );
}
