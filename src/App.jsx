import { BrowserRouter as Router, Navigate, Outlet, Route, Routes, Link } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Intake from './pages/Intake';
import LabAnalysis from './pages/LabAnalysis';
import Appointments from './pages/Appointments';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Signup from './pages/Signup';
import VerifyEmail from './pages/VerifyEmail';
import TwoFactorChallenge from './pages/TwoFactorChallenge';
import SecuritySettings from './pages/SecuritySettings';
import NearbyFacilities from './pages/NearbyFacilities';
import Trends from './pages/Trends';
import Chatbot from './pages/Chatbot';
import { useAuth } from './context/AuthContext';

function AppShell() {
  return (
    <div className="app-shell p-4 lg:p-5 relative">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] w-full max-w-[1440px] gap-4 lg:gap-5">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
          <Header />
          <main className="mt-4 flex-1 relative">
            <div className="mx-auto w-full max-w-7xl space-y-5">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      <Link
        to="/chat"
        title="Open Care Bot"
        className="fixed bottom-24 right-6 lg:bottom-10 lg:right-10 z-50 flex h-14 w-14 lg:h-16 lg:w-16 items-center justify-center rounded-full bg-primary text-white shadow-2xl shadow-primary/30 transition-all hover:scale-105 active:scale-95 group border border-white/20"
      >
        <span className="material-symbols-outlined text-[26px] lg:text-[30px] group-hover:animate-pulse">smart_toy</span>
      </Link>
    </div>
  );
}

function ProtectedRoutes() {
  const { isAuthenticated, sessionChecked } = useAuth();

  if (!sessionChecked) {
    return (
      <div className="flex fixed inset-0 items-center justify-center bg-white dark:bg-slate-900 z-[9999] px-6">
        <div className="surface-card w-full max-w-sm p-10 text-center shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-primary/20 shadow-lg shadow-primary/5 animate-pulse">
               <span className="material-symbols-outlined text-primary text-3xl">health_and_safety</span>
            </div>
            <p className="section-eyebrow">CareAI</p>
            <h1 className="section-title mt-4 text-xl">Restoring Workspace</h1>
            <p className="section-copy mt-3 text-slate-500">
              Verifying your secure sign-in before opening your health dashboard.
            </p>
            <div className="mt-8 flex justify-center">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate replace to="/login" />;
  }

  return <AppShell />;
}

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, sessionChecked } = useAuth();

  if (!sessionChecked) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate replace to="/" />;
  }

  return children;
}

function AdminOnlyRoute({ children }) {
  const { currentUser } = useAuth();

  if (currentUser?.role !== 'admin') {
    return <Navigate replace to="/" />;
  }

  return children;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={(
            <GuestOnlyRoute>
              <Login />
            </GuestOnlyRoute>
          )}
        />
        <Route
          path="/signup"
          element={(
            <GuestOnlyRoute>
              <Signup />
            </GuestOnlyRoute>
          )}
        />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/2fa-challenge" element={<TwoFactorChallenge />} />
        <Route element={<ProtectedRoutes />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/diagnosis" element={<Intake />} />
          <Route path="/labs" element={<LabAnalysis />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/nearby" element={<NearbyFacilities />} />
          <Route path="/trends" element={<Trends />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/chat" element={<Chatbot />} />
          <Route path="/settings/security" element={<SecuritySettings />} />
          <Route
            path="/admin"
            element={(
              <AdminOnlyRoute>
                <Admin />
              </AdminOnlyRoute>
            )}
          />
        </Route>
        <Route path="*" element={<Navigate replace to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
