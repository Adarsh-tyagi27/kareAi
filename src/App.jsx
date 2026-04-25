import { BrowserRouter as Router, Navigate, Outlet, Route, Routes } from 'react-router-dom';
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
import SOSButton from './components/SOSButton';
import { useAuth } from './context/AuthContext';

function AppShell() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <Header />
        <main className="flex-1 overflow-y-auto pt-36 px-8 pb-32">
          <div className="max-w-7xl mx-auto w-full space-y-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function ProtectedRoutes() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate replace to="/login" />;
  }

  return <AppShell />;
}

function GuestOnlyRoute({ children }) {
  const { isAuthenticated } = useAuth();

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
        <Route
          path="/verify-email"
          element={<VerifyEmail />}
        />
        <Route
          path="/2fa-challenge"
          element={<TwoFactorChallenge />}
        />
        <Route element={<ProtectedRoutes />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/diagnosis" element={<Intake />} />
          <Route path="/labs" element={<LabAnalysis />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/nearby" element={<NearbyFacilities />} />
          <Route path="/trends" element={<Trends />} />
          <Route path="/profile" element={<Profile />} />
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
