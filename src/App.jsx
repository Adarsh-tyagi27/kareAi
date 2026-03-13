import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Intake from './pages/Intake';
import LabAnalysis from './pages/LabAnalysis';
import Appointments from './pages/Appointments';
import Profile from './pages/Profile';

function App() {
  return (
    <Router>
      <div className="flex w-full min-h-screen">
        <Sidebar />
        <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
          <Header />
          <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/diagnosis" element={<Intake />} />
              <Route path="/labs" element={<LabAnalysis />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/profile" element={<Profile />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}

export default App;
