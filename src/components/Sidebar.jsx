import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { currentUser, logout } = useAuth();

  return (
    <aside className="w-72 hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 h-screen sticky top-0 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md">
      <div className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-white">
          <span className="material-symbols-outlined">health_and_safety</span>
        </div>
        <div>
          <h1 className="font-bold text-lg leading-none">CareAI</h1>
          <p className="text-xs text-slate-500 font-medium">Premium Care</p>
        </div>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        <NavLink to="/" className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-primary text-white font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
          <span className="material-symbols-outlined">dashboard</span>
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/diagnosis" className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-primary text-white font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
          <span className="material-symbols-outlined">stethoscope</span>
          <span>Diagnosis</span>
        </NavLink>
        <NavLink to="/labs" className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-primary text-white font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
          <span className="material-symbols-outlined">science</span>
          <span>Labs</span>
        </NavLink>
        <NavLink to="/appointments" className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-primary text-white font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
          <span className="material-symbols-outlined">calendar_today</span>
          <span>Appointments</span>
        </NavLink>
        <NavLink to="/profile" className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-primary text-white font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
          <span className="material-symbols-outlined">person</span>
          <span>Profile</span>
        </NavLink>
        {currentUser?.role === 'admin' ? (
          <NavLink to="/admin" className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-primary text-white font-medium' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            <span className="material-symbols-outlined">admin_panel_settings</span>
            <span>Admin</span>
          </NavLink>
        ) : null}
      </nav>
      <div className="p-6">
        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold overflow-hidden">
            {currentUser?.avatarInitials}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-bold truncate">{currentUser?.name}</p>
            <p className="text-xs text-slate-500">{currentUser?.plan}</p>
          </div>
          <button className="text-slate-400 hover:text-primary transition-colors" onClick={logout} type="button">
            <span className="material-symbols-outlined text-sm">logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
