import React from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { LayoutDashboard, Stethoscope, ClipboardType, User, BotMessageSquare, Menu, X, Bell } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CareAILogo } from "./ui/CareAILogo";
import { Button } from "./ui/button";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/doctors", label: "Directory", icon: Stethoscope },
  { path: "/intake", label: "Symptom Intake", icon: ClipboardType },
  { path: "/profile", label: "Patient Profile", icon: User },
  { path: "/chat", label: "Care AI", icon: BotMessageSquare },
];

export function Shell() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const location = useLocation();

  // Close mobile menu on navigate
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Inject Custom Favicon
  React.useEffect(() => {
    const faviconSvg = `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" rx="28" fill="#3B82F6"/><path d="M65 42H58V35C58 31.134 54.866 28 51 28H49C45.134 28 42 31.134 42 35V42H35C31.134 42 28 45.134 28 49V51C28 54.866 31.134 58 35 58H42V65C42 68.866 45.134 72 49 72H51C54.866 72 58 68.866 58 65V58H65C68.866 58 72 54.866 72 51V49C72 45.134 68.866 42 65 42Z" fill="white" /><circle cx="50" cy="50" r="4" fill="#1D4ED8" /><path d="M50 46V36 M50 54V64 M46 50H36 M54 50H64" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round"/><circle cx="50" cy="35" r="2" fill="#1D4ED8" /><circle cx="50" cy="65" r="2" fill="#1D4ED8" /><circle cx="35" cy="50" r="2" fill="#1D4ED8" /><circle cx="65" cy="50" r="2" fill="#1D4ED8" /></svg>`;
    const dataUrl = `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`;
    
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = dataUrl;
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 relative flex font-sans">
      {/* Ambient gradient backgrounds */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden flex items-center justify-center -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-100/50 rounded-full blur-3xl opacity-70"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-sky-100/40 rounded-full blur-3xl opacity-70"></div>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white/70 backdrop-blur-xl border-r border-slate-200/50 fixed inset-y-0 left-0 z-20 shadow-sm">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <CareAILogo size={40} />
            <span className="font-display font-bold text-2xl text-slate-900 tracking-tight">CareAI</span>
          </div>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-200/50"
                      : "text-slate-600 hover:bg-white/80 hover:text-blue-700"
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-200/50">
          <div className="flex items-center gap-3 px-2">
            <img 
              src="https://images.unsplash.com/photo-1762522921456-cdfe882d36c3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMHByb2Zlc3Npb25hbCUyMHdvbWFuJTIwcG9ydHJhaXQlMjBzbWlsaW5nfGVufDF8fHx8MTc3NzMxMzY2NXww&ixlib=rb-4.1.0&q=80&w=1080"
              alt="Patient"
              className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">Sarah Jenkins</p>
              <p className="text-xs text-slate-500 truncate">sarah.j@example.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 bg-white/70 backdrop-blur-xl border-b border-slate-200/50 fixed top-0 inset-x-0 z-30 shadow-sm">
        <div className="flex items-center gap-2">
          <CareAILogo size={32} />
          <span className="font-display font-bold text-xl text-slate-900">CareAI</span>
        </div>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed inset-x-0 top-[73px] bottom-0 z-20 bg-white/95 backdrop-blur-xl border-t border-slate-200/50 overflow-y-auto"
          >
            <nav className="p-4 space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-4 rounded-2xl font-medium ${
                        isActive
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`
                    }
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 pt-20 md:pt-0 min-h-screen relative z-10">
        {/* Top bar for desktop */}
        <header className="hidden md:flex h-20 items-center justify-between px-8 bg-transparent">
          <div>
             <h2 className="font-display text-2xl font-bold text-slate-900">Welcome back, Sarah</h2>
             <p className="text-slate-500">Here is your daily health overview.</p>
          </div>
          <div className="flex items-center gap-4">
            <button className="relative p-2.5 bg-white/60 hover:bg-white/80 rounded-full border border-slate-200/50 backdrop-blur-md transition-all">
              <Bell className="w-5 h-5 text-slate-600" />
              <span className="absolute top-2 right-2.5 w-2 h-2 bg-blue-500 rounded-full border border-white"></span>
            </button>
            <Button asChild className="rounded-full px-5 py-5 gap-2 shadow-md hover:shadow-lg transition-all" variant="default">
              <NavLink to="/chat">
                <BotMessageSquare className="w-5 h-5" />
                Ask AI
              </NavLink>
            </Button>
          </div>
        </header>

        <div className="p-4 md:p-8 pt-4 md:pt-4 max-w-6xl mx-auto pb-24">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
