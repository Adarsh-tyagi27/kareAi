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
import { useAuth } from './context/AuthContext';

function AppShell() {
  return (
    <div className="flex w-full min-h-screen">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <Header />
        <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
          <Outlet />
        </div>
      </main>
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
        <Route element={<ProtectedRoutes />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/diagnosis" element={<Intake />} />
          <Route path="/labs" element={<LabAnalysis />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/profile" element={<Profile />} />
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
