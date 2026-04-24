import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { currentUser, logout } = useAuth();

  const navItems = [
    { to: '/', icon: 'dashboard', label: 'Dashboard' },
    { to: '/diagnosis', icon: 'stethoscope', label: 'Diagnosis' },
    { to: '/labs', icon: 'science', label: 'Labs' },
    { to: '/appointments', icon: 'calendar_today', label: 'Appointments' },
    { to: '/nearby', icon: 'location_on', label: 'Nearby' },
    { to: '/trends', icon: 'trending_up', label: 'Trends' },
    { to: '/profile', icon: 'person', label: 'Profile' },
  ];

  if (currentUser?.role === 'admin') {
    navItems.push({ to: '/admin', icon: 'admin_panel_settings', label: 'Admin' });
  }

  return (
    <nav className="fixed top-[130px] left-1/2 -translate-x-1/2 z-[100] group/nav">
      <div className="flex items-center h-[52px] p-1.5 rounded-full bg-[#1A1A1A] border border-slate-700/80 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.5)] backdrop-blur-3xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">

        {/* Logo Node */}
        <div className="flex items-center justify-center px-1 pr-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/nav:pr-4">
          <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/nav:bg-primary group-hover/nav:text-white group-hover/nav:shadow-lg group-hover/nav:shadow-primary/40">
            <span className="material-symbols-outlined text-[18px]">health_and_safety</span>
          </div>
        </div>

        {/* Dynamic Island Links */}
        <div className="flex items-center gap-1 border-l border-white/10 pl-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/nav:pl-3 group-hover/nav:gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-center h-10 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden ${isActive
                  ? 'bg-white/10 text-white px-3 group-hover/nav:px-4 group-hover/nav:bg-white/20'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white px-3 group-hover/nav:px-4'
                }`
              }
            >
              <div className="flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[20px] transition-transform duration-300">
                  {item.icon}
                </span>
                {/* Expandable text */}
                <div className="max-w-0 opacity-0 group-hover/nav:max-w-[120px] group-hover/nav:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                  <span className="whitespace-nowrap text-sm font-semibold tracking-wide pr-1">
                    {item.label}
                  </span>
                </div>
              </div>
            </NavLink>
          ))}
        </div>

        <div className="w-px h-6 bg-white/10 mx-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/nav:mx-3" />

        {/* Expandable Logout */}
        <button
          onClick={logout}
          className="flex items-center justify-center h-10 px-3 group-hover/nav:px-4 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] text-slate-400 hover:bg-red-500/15 hover:text-red-500 overflow-hidden"
          type="button"
        >
          <div className="flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[20px] transition-transform duration-300">
              logout
            </span>
            <div className="max-w-0 opacity-0 group-hover/nav:max-w-[100px] group-hover/nav:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
              <span className="whitespace-nowrap text-sm font-semibold tracking-wide pr-1">
                Logout
              </span>
            </div>
          </div>
        </button>
      </div>
    </nav>
  );
}
