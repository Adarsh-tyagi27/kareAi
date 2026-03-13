import { useState, useEffect } from 'react';

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [formData, setFormData] = useState({
    patientName: '',
    doctorName: 'Dr. House',
    date: '',
    time: '10:00 AM',
    reason: '',
    status: 'Pending'
  });

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const resp = await fetch(`http://${window.location.hostname}:3001/api/appointments`);
      const data = await resp.json();
      setAppointments(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://${window.location.hostname}:3001/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      setFormData({ ...formData, patientName: '', date: '', reason: '' });
      fetchAppointments();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 space-y-8">
      {/* Filters and Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="bg-white dark:bg-slate-800 border border-primary/10 rounded-lg flex p-1">
            <button className="px-4 py-1.5 rounded-md text-sm font-bold bg-primary text-white">Upcoming</button>
            <button className="px-4 py-1.5 rounded-md text-sm font-medium text-slate-500 hover:text-primary transition-colors">Past</button>
          </div>
          <div className="relative group">
            <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-primary/10 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300">
              <span className="material-symbols-outlined text-lg">filter_alt</span>
              All Departments
              <span className="material-symbols-outlined text-lg">expand_more</span>
            </button>
          </div>
          <div className="relative group">
            <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-primary/10 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300">
              <span className="material-symbols-outlined text-lg">star</span>
              All Doctors
              <span className="material-symbols-outlined text-lg">expand_more</span>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input className="pl-10 pr-4 py-2 border-primary/10 bg-white dark:bg-slate-800 rounded-lg text-sm focus:ring-primary focus:border-primary w-64 outline-none" placeholder="Search appointments..." type="text"/>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Calendar View Section */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-primary/10 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <button className="p-1 hover:bg-primary/5 rounded-full transition-colors">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <h3 className="font-bold text-lg text-primary dark:text-slate-100">October 2023</h3>
              <button className="p-1 hover:bg-primary/5 rounded-full transition-colors">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
            <div className="grid grid-cols-7 gap-y-2 text-center mb-2">
              <span className="text-xs font-bold text-slate-400">S</span>
              <span className="text-xs font-bold text-slate-400">M</span>
              <span className="text-xs font-bold text-slate-400">T</span>
              <span className="text-xs font-bold text-slate-400">W</span>
              <span className="text-xs font-bold text-slate-400">T</span>
              <span className="text-xs font-bold text-slate-400">F</span>
              <span className="text-xs font-bold text-slate-400">S</span>
            </div>
            <div className="grid grid-cols-7 gap-y-1">
              {/* Calendar Days */}
              <button className="h-10 w-full text-sm text-slate-300">24</button>
              <button className="h-10 w-full text-sm text-slate-300">25</button>
              <button className="h-10 w-full text-sm text-slate-300">26</button>
              <button className="h-10 w-full text-sm text-slate-300">27</button>
              <button className="h-10 w-full text-sm text-slate-300">28</button>
              <button className="h-10 w-full text-sm text-slate-300">29</button>
              <button className="h-10 w-full text-sm text-slate-300">30</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">1</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">2</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">3</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">4</button>
              <button className="h-10 w-full text-sm font-bold bg-primary text-white rounded-lg shadow-md shadow-primary/20">5</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors relative">
                6
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></span>
              </button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">7</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors relative">
                8
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></span>
              </button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">9</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">10</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors relative">
                11
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></span>
              </button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">12</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">13</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">14</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">15</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">16</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">17</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">18</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">19</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">20</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">21</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">22</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">23</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">24</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">25</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">26</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">27</button>
              <button className="h-10 w-full text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors">28</button>
            </div>
          </div>
          {/* New Appointment Form */}
          <div className="bg-primary/5 dark:bg-primary/20 rounded-xl p-6 border border-primary/10">
            <h4 className="font-bold text-primary dark:text-slate-100 mb-4">Book Appointment</h4>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input 
                type="text" 
                placeholder="Patient Name" 
                required
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-primary"
                value={formData.patientName}
                onChange={e => setFormData({...formData, patientName: e.target.value})}
              />
              <input 
                type="date" 
                required
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-primary"
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
              />
              <input 
                type="text" 
                placeholder="Reason / Symptoms" 
                required
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-primary"
                value={formData.reason}
                onChange={e => setFormData({...formData, reason: e.target.value})}
              />
              <button type="submit" className="w-full py-2 bg-primary text-white rounded-lg text-sm font-bold shadow-md hover:bg-primary/90 transition-all">Submit</button>
            </form>
          </div>
        </div>
        {/* Appointment List Section */}
        <div className="xl:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">Schedule for Today</h3>
            <span className="text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">4 Appointments</span>
          </div>
          <div className="space-y-4">
            { appointments.length === 0 ? (
              <p className="text-slate-500">No appointments scheduled.</p>
            ) : (
              appointments.map(appt => (
                <div key={appt._id} className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-primary/10 shadow-sm hover:border-primary/30 transition-all group">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-lg bg-center bg-cover bg-no-repeat shrink-0 bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                        <span className="material-symbols-outlined text-slate-400">person</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100">{appt.doctorName}</h4>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">Consultation</span>
                        </div>
                        <p className="text-sm text-slate-500 mb-3 flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">schedule</span>
                          {appt.date} • {appt.time}
                        </p>
                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-slate-400">person</span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Patient: {appt.patientName}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-slate-400">info</span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Reason: {appt.reason}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-3">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">{appt.status}</span>
                      <button className="text-slate-400 hover:text-primary transition-colors opacity-0 group-hover:opacity-100">
                        <span className="material-symbols-outlined">more_horiz</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
