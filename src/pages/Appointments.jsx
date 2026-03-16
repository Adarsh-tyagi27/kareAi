import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DOCTOR_LIST } from '../data/doctors';

const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM', '06:30 PM'];
const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const buildCalendarDays = (monthDate) => {
  const startOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const endOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  const calendarStart = new Date(startOfMonth);
  calendarStart.setDate(startOfMonth.getDate() - startOfMonth.getDay());
  const calendarEnd = new Date(endOfMonth);
  calendarEnd.setDate(endOfMonth.getDate() + (6 - endOfMonth.getDay()));

  const days = [];
  const cursor = new Date(calendarStart);

  while (cursor <= calendarEnd) {
    days.push({
      iso: formatDateInput(cursor),
      dayOfMonth: cursor.getDate(),
      inCurrentMonth: cursor.getMonth() === monthDate.getMonth()
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
};

export default function Appointments() {
  const { currentUser, apiFetch } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Tabs: 'directory' or 'my_appointments'
  const [activeTab, setActiveTab] = useState('directory');

  // Booking Modal State
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [bookingForm, setBookingForm] = useState({ date: '', time: '', patientName: '', reason: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);
  
  // My Appointments Filters
  const [scheduleView, setScheduleView] = useState('upcoming');

  useEffect(() => {
    if (currentUser?.id) {
      fetchAppointments();
      setBookingForm(prev => ({ ...prev, patientName: currentUser.name || '' }));
    }
  }, [currentUser?.id]);

  const calendarDays = useMemo(() => buildCalendarDays(selectedMonth), [selectedMonth]);

  const fetchAppointments = async () => {
    if (!currentUser?.id) return;
    setIsLoading(true);
    try {
      const resp = await apiFetch('/api/appointments');
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Unable to load appointments.');
      setAppointments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAppointments = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return appointments.filter((appt) => {
      const apptDate = new Date(`${appt.date}T00:00:00`);
      const isPast = !Number.isNaN(apptDate.getTime()) && apptDate < today;
      return scheduleView === 'past' ? isPast : !isPast;
    });
  }, [appointments, scheduleView]);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!bookingForm.date) return setErrorMessage('Please select a date.');
    if (!bookingForm.time) return setErrorMessage('Please select a time slot.');
    if (!bookingForm.patientName || !bookingForm.reason) return setErrorMessage('Please fill out all details.');

    setIsSubmitting(true);
    setErrorMessage('');
    
    try {
      const response = await apiFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: bookingForm.patientName,
          doctorName: selectedDoctor.name,
          date: bookingForm.date,
          time: bookingForm.time,
          reason: bookingForm.reason,
          status: 'Scheduled'
        })
      });
      if (!response.ok) throw new Error('Unable to save appointment.');
      
      await fetchAppointments();
      setIsBookingSuccess(true);
    } catch (err) {
      setErrorMessage(err.message || 'Unable to save appointment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
          <span className="material-symbols-outlined text-primary text-4xl">calendar_month</span>
          Appointments
        </h1>
        
        <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex shrink-0">
          <button 
            onClick={() => setActiveTab('directory')}
            className={`px-4 sm:px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'directory' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Find a Doctor
          </button>
          <button 
            onClick={() => setActiveTab('my_appointments')}
            className={`px-4 sm:px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'my_appointments' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            My Appointments
          </button>
        </div>
      </div>

      {activeTab === 'directory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in zoom-in-95 duration-300">
          {DOCTOR_LIST.map((doctor, idx) => (
            <div key={idx} className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-3xl p-6 shadow-xl shadow-slate-200/20 dark:shadow-none hover:border-primary/30 transition-all flex flex-col pt-8 relative overflow-hidden group">
              
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] pointer-events-none group-hover:scale-110 group-hover:bg-primary/10 transition-transform duration-500" />
              
              <div className="flex gap-5 mb-5 relative z-10">
                <img src={doctor.image} alt={doctor.name} className="w-20 h-20 bg-primary/10 rounded-2xl shrink-0 border border-primary/20" />
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{doctor.name}</h3>
                  <p className="text-primary font-bold text-sm mb-2">{doctor.speciality}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-700/50 px-2 py-0.5 rounded-md">
                    <span className="material-symbols-outlined text-[12px]">workspace_premium</span>
                    {doctor.experience}
                  </span>
                </div>
              </div>

              <div className="space-y-3 mb-6 flex-1 relative z-10">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-slate-400 text-[18px] mt-0.5">school</span>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Alma Mater</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{doctor.almaMater}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-slate-400 text-[18px] mt-0.5">local_hospital</span>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Hospital</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{doctor.hospital}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-slate-400 text-[18px] mt-0.5">location_on</span>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Location</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{doctor.location}</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => {
                  setSelectedDoctor(doctor);
                  setIsBookingSuccess(false);
                  setBookingForm(prev => ({ ...prev, date: '', time: '', reason: '' }));
                  setErrorMessage('');
                }}
                className="w-full py-3 bg-gradient-to-r from-primary to-[#2d436b] text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all relative z-10 flex items-center justify-center gap-2 group-hover:shadow-primary/40"
              >
                <span className="material-symbols-outlined text-lg">event_available</span>
                Book Appointment
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'my_appointments' && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 lg:p-10 shadow-xl shadow-slate-200/20 dark:shadow-none animate-in fade-in duration-300">
          <div className="flex items-center justify-between mb-8 border-b border-slate-100 dark:border-slate-700 pb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Your Schedule</h2>
            <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg flex p-1">
              <button
                type="button"
                onClick={() => setScheduleView('upcoming')}
                className={`px-3 sm:px-5 py-2 rounded-md text-sm transition-colors ${scheduleView === 'upcoming' ? 'font-bold bg-primary text-white shadow-md shadow-primary/20' : 'font-medium text-slate-500 hover:text-primary'}`}
              >
                Upcoming
              </button>
              <button
                type="button"
                onClick={() => setScheduleView('past')}
                className={`px-3 sm:px-5 py-2 rounded-md text-sm transition-colors ${scheduleView === 'past' ? 'font-bold bg-primary text-white shadow-md shadow-primary/20' : 'font-medium text-slate-500 hover:text-primary'}`}
              >
                Past
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center p-10">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-200 dark:border-slate-700">
                  <span className="material-symbols-outlined text-4xl text-slate-400">event_busy</span>
                </div>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 mb-1">No appointments found</h3>
                <p className="text-slate-500">You don't have any {scheduleView} appointments at the moment.</p>
                {scheduleView === 'upcoming' && (
                  <button 
                    onClick={() => setActiveTab('directory')}
                    className="mt-6 px-6 py-2 bg-primary/10 text-primary font-bold rounded-lg hover:bg-primary/20 transition-colors"
                  >
                    Find a Doctor
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredAppointments.map(appt => {
                  const docInfo = DOCTOR_LIST.find(d => d.name === appt.doctorName) || { speciality: 'General' };
                  return (
                    <div key={appt._id} className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-5 rounded-2xl flex items-start gap-4 hover:border-primary/30 transition-all">
                      <div className="w-14 h-14 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl flex flex-col items-center justify-center shrink-0 shadow-sm">
                        <span className="text-xs font-bold text-primary uppercase">{new Date(`${appt.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short' })}</span>
                        <span className="text-lg font-extrabold text-slate-900 dark:text-white leading-none mt-1">{new Date(`${appt.date}T00:00:00`).getDate()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h4 className="font-bold text-slate-900 dark:text-white truncate">{appt.doctorName}</h4>
                          <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${appt.status === 'Scheduled' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-slate-200 text-slate-600 dark:bg-slate-700'}`}>
                            {appt.status}
                          </span>
                        </div>
                        <p className="text-xs text-primary font-semibold mb-3">{docInfo.speciality}</p>
                        <div className="space-y-1.5">
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px]">schedule</span>
                            {appt.time}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px]">person</span>
                            Patient: <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{appt.patientName}</span>
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2">
                            <span className="material-symbols-outlined text-[14px] mt-0.5">medical_information</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300 line-clamp-2">{appt.reason}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Booking Modal Overlay */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 duration-300 max-h-[95vh] md:max-h-[85vh]">
            
            {/* Left side: Doctor Summary (hidden on small screens) */}
            <div className="hidden md:flex flex-col bg-slate-50 dark:bg-slate-800/50 w-1/3 p-8 border-r border-slate-200 dark:border-slate-700 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-bl-full pointer-events-none" />
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 relative z-10">Booking Details</h3>
              <img src={selectedDoctor.image} alt={selectedDoctor.name} className="w-24 h-24 bg-white dark:bg-slate-700 rounded-2xl mb-4 shadow-md border border-slate-200 dark:border-slate-600 relative z-10" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1 relative z-10">{selectedDoctor.name}</h2>
              <p className="text-primary font-bold text-sm mb-6 relative z-10">{selectedDoctor.speciality}</p>
              
              <div className="space-y-4 text-sm mt-auto relative z-10">
                <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-lg">school</span>
                  <span>{selectedDoctor.almaMater}</span>
                </div>
                <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-lg">local_hospital</span>
                  <span>{selectedDoctor.hospital}</span>
                </div>
                <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-lg">location_on</span>
                  <span>{selectedDoctor.location}</span>
                </div>
              </div>
            </div>

            {/* Right side: Booking Form & Calendar */}
            <div className="flex-1 flex flex-col p-6 sm:p-8 overflow-y-auto">
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">event</span>
                  {isBookingSuccess ? 'Booking Confirmed' : 'Schedule Visit'}
                </h2>
                <button onClick={() => setSelectedDoctor(null)} className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-full transition-colors">
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>

              {isBookingSuccess ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-500 py-10">
                  <div className="w-24 h-24 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mb-6 border-4 border-white dark:border-slate-900 shadow-xl shadow-emerald-500/20">
                    <span className="material-symbols-outlined text-5xl text-emerald-500">check_circle</span>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">You're all set!</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-8 text-[15px] leading-relaxed">
                    Your appointment with <strong className="text-slate-700 dark:text-slate-300">{selectedDoctor.name}</strong> on <strong className="text-slate-700 dark:text-slate-300">{new Date(`${bookingForm.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</strong> at <strong className="text-slate-700 dark:text-slate-300">{bookingForm.time}</strong> has been confirmed.
                  </p>
                  <button 
                    onClick={() => {
                      setSelectedDoctor(null);
                      setActiveTab('my_appointments');
                      setScheduleView('upcoming');
                    }}
                    className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-3.5 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg"
                  >
                    View My Appointments
                  </button>
                </div>
              ) : (
                <>
                  {errorMessage && (
                    <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-xl text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-2">
                      <span className="material-symbols-outlined">error</span>
                      {errorMessage}
                    </div>
                  )}

                  <form onSubmit={handleBookSubmit} className="space-y-8">
                
                {/* 1. Select Date */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs shadow-md shadow-primary/20">1</span>
                    Select a Date
                  </h3>
                  <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 md:p-5">
                    <div className="flex items-center justify-between mb-4 px-2">
                      <button type="button" onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1))} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"><span className="material-symbols-outlined text-slate-600 dark:text-slate-300">chevron_left</span></button>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                      <button type="button" onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1))} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"><span className="material-symbols-outlined text-slate-600 dark:text-slate-300">chevron_right</span></button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center mb-2">
                      {WEEKDAY_LABELS.map(l => <span key={l} className="text-[11px] font-bold text-slate-400">{l}</span>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map(day => (
                        <button
                          key={day.iso}
                          type="button"
                          onClick={() => setBookingForm(p => ({...p, date: day.iso}))}
                          className={`h-9 text-sm rounded-lg flex items-center justify-center transition-all ${
                            bookingForm.date === day.iso 
                              ? 'bg-primary text-white font-bold shadow-md shadow-primary/30 ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' 
                              : day.inCurrentMonth ? 'text-slate-700 dark:text-slate-300 font-medium hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm border border-transparent hover:border-slate-200 dark:hover:border-slate-600' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        >
                          {day.dayOfMonth}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Select Time */}
                <div className="animate-in fade-in duration-500">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-md transition-colors ${bookingForm.date ? 'bg-primary text-white shadow-primary/20' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>2</span>
                    Select a Time
                  </h3>
                  <div className={`grid grid-cols-2 md:grid-cols-3 gap-3 transition-opacity ${!bookingForm.date ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                    {TIME_SLOTS.map(time => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setBookingForm(p => ({...p, time}))}
                        className={`py-3 rounded-xl text-sm font-bold transition-all border ${
                          bookingForm.time === time 
                            ? 'bg-primary border-primary text-white shadow-md shadow-primary/20 ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' 
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Patient Details form with dedicated Reason section */}
                <div className={`animate-in fade-in duration-500 ${(!bookingForm.date || !bookingForm.time) ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-md transition-colors ${bookingForm.date && bookingForm.time ? 'bg-primary text-white shadow-primary/20' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>3</span>
                    Patient Details
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 ml-1">Patient Name</label>
                      <input 
                        type="text" 
                        required
                        className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                        value={bookingForm.patientName}
                        onChange={e => setBookingForm(p => ({...p, patientName: e.target.value}))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 ml-1 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">edit_note</span>
                        Reason for Visit
                      </label>
                      <textarea 
                        required
                        placeholder="Please describe your symptoms, condition, or the reason for this appointment..."
                        className="w-full min-h-[120px] resize-none bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all text-[15px] leading-relaxed"
                        value={bookingForm.reason}
                        onChange={e => setBookingForm(p => ({...p, reason: e.target.value}))}
                      ></textarea>
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <button 
                  type="submit" 
                  disabled={isSubmitting || !bookingForm.date || !bookingForm.time || !bookingForm.reason || !bookingForm.patientName}
                  className="w-full bg-gradient-to-r from-primary to-[#2d436b] hover:from-primary hover:to-primary text-white font-bold py-4 rounded-xl shadow-xl shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none mt-4"
                >
                  {isSubmitting ? 'Confirming Appointment...' : 'Confirm Appointment'}
                  {!isSubmitting && <span className="material-symbols-outlined">check_circle</span>}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
      )}

    </div>
  );
}
