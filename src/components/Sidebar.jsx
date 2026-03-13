import { NavLink } from 'react-router-dom';

export default function Sidebar() {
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
      </nav>
      <div className="p-6">
        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-300 overflow-hidden">
            <img className="w-full h-full object-cover" data-alt="Alex profile picture" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsYwDoSh39YZT7fjdV_tCVFjjR-1-N9BeTrxs1S2fM4WB_DNOwF3qjpbZ-R1gxXbrItt0jdL9wmK2qQr4ict20xO-7o5XHHreXNpvIrKwTRQUzlnL9PjflkuVXMmh-OD0LPVa_mr-Aga6kSGoJCt36Ufxktrpsgqlhz46a9WZIPpAJPSQecJ_7_76lCofFqBokRaIch43c9ocDO6s1yN-s_64KcmnuFwBbPfJYnK9NEOKQUfgomPJEPLMjOIxtU6b8D5oXgQq4riee"/>
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-bold truncate">Alex Johnson</p>
            <p className="text-xs text-slate-500">Premium Member</p>
          </div>
          <span className="material-symbols-outlined text-slate-400 text-sm">logout</span>
        </div>
      </div>
    </aside>
  );
}
