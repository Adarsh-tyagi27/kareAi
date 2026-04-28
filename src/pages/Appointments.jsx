import { useCallback, useEffect, useMemo, useState } from 'react';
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

  const fetchAppointments = useCallback(async () => {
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
  }, [apiFetch, currentUser?.id]);

  useEffect(() => {
    if (currentUser?.id) {
      fetchAppointments();
      setBookingForm((prev) => ({ ...prev, patientName: currentUser?.name || '' }));
    }
  }, [currentUser?.id, currentUser?.name, fetchAppointments]);

  const calendarDays = useMemo(() => buildCalendarDays(selectedMonth), [selectedMonth]);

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
    <div className="space-y-6">
      
      <div className="surface-card p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between relative z-10">
          <div>
            <p className="section-eyebrow">Professional Care</p>
            <h1 className="section-title mt-2">Appointments</h1>
            <p className="section-copy mt-2 max-w-2xl text-slate-500">
              Schedule visits with top-rated specialists and manage your upcoming care plan in one secure workspace.
            </p>
          </div>
        
          <div className="surface-subtle flex shrink-0 p-1 bg-slate-100 dark:bg-slate-800/50 rounded-2xl">
            <button 
              onClick={() => setActiveTab('directory')}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:px-6 hover:scale-[1.02] active:scale-[0.98] ${activeTab === 'directory' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Find a Specialist
            </button>
            <button 
              onClick={() => setActiveTab('my_appointments')}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:px-6 hover:scale-[1.02] active:scale-[0.98] ${activeTab === 'my_appointments' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              My Schedule
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'directory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in zoom-in-95 duration-300">
          {DOCTOR_LIST.map((doctor, idx) => (
            <div key={idx} className="surface-card relative flex flex-col overflow-hidden p-6 pt-8 transition-all hover:border-primary/40 hover:shadow-lg group hover:-translate-y-1">
              <div className="absolute top-0 right-0 h-24 w-24 rounded-bl-[60px] bg-primary/5 group-hover:bg-primary/10 transition-colors pointer-events-none" />
              
              <div className="flex gap-5 mb-6 relative z-10">
                <div className="relative">
                  <img src={doctor.image} alt={doctor.name} className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl shrink-0 border border-slate-200 dark:border-slate-700 object-cover shadow-sm" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" title="Available now"></div>
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight truncate">{doctor.name}</h3>
                  <p className="text-primary font-black text-[10px] uppercase tracking-widest mt-1">{doctor.speciality}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-amber-400 text-sm">star</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">4.9</span>
                    <span className="text-[10px] text-slate-400 font-medium">({doctor.experience})</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4 mb-8 flex-1 relative z-10 border-t border-slate-100 dark:border-slate-800/50 pt-5">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-slate-400 text-[18px]">school</span>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Education</p>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">{doctor.almaMater}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-slate-400 text-[18px]">local_hospital</span>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Clinic</p>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">{doctor.hospital}</p>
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
                className="w-full py-3 bg-slate-900 dark:bg-primary text-white text-xs font-extrabold rounded-xl shadow-lg hover:shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all relative z-10 flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-lg">calendar_add_on</span>
                Schedule Visit
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'my_appointments' && (
        <div className="surface-card animate-in fade-in p-6 duration-300 lg:p-10">
          <div className="mb-8 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Your schedule</h2>
            <div className="surface-subtle flex p-1 bg-slate-100 dark:bg-slate-800/50 rounded-xl">
              <button
                type="button"
                onClick={() => setScheduleView('upcoming')}
                className={`rounded-lg px-3 py-1.5 text-xs transition-colors sm:px-5 ${scheduleView === 'upcoming' ? 'bg-primary font-bold text-white shadow-md shadow-primary/20' : 'font-medium text-slate-500 hover:text-primary'}`}
              >
                Upcoming
              </button>
              <button
                type="button"
                onClick={() => setScheduleView('past')}
                className={`rounded-lg px-3 py-1.5 text-xs transition-colors sm:px-5 ${scheduleView === 'past' ? 'bg-primary font-bold text-white shadow-md shadow-primary/20' : 'font-medium text-slate-500 hover:text-primary'}`}
              >
                Past
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="text-center py-20 px-4">
                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-200 dark:border-slate-700 shadow-sm">
                  <span className="material-symbols-outlined text-4xl text-slate-300">event_busy</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">No appointments found</h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-xs mx-auto text-sm">You don't have any {scheduleView} appointments at the moment.</p>
                {scheduleView === 'upcoming' && (
                  <button 
                    onClick={() => setActiveTab('directory')}
                    className="mt-8 px-8 py-3 bg-primary text-white font-bold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-primary/20 text-xs"
                  >
                    Browse Specialists
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredAppointments.map(appt => {
                  const docInfo = DOCTOR_LIST.find(d => d.name === appt.doctorName) || { speciality: 'General' };
                  return (
                    <div key={appt._id} className="surface-subtle flex items-start gap-5 p-6 transition-all hover:border-primary/40 group relative overflow-hidden border border-slate-100 dark:border-slate-800 rounded-2xl">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                      
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm relative z-10">
                        <span className="text-[10px] font-black text-primary uppercase tracking-wider">{new Date(`${appt.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short' })}</span>
                        <span className="mt-1 text-2xl font-black leading-none text-slate-900 dark:text-white">{new Date(`${appt.date}T00:00:00`).getDate()}</span>
                      </div>
                      
                      <div className="flex-1 min-w-0 relative z-10">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h4 className="truncate font-bold text-slate-900 dark:text-white text-base">{appt.doctorName}</h4>
                          <span className={`shrink-0 rounded-lg px-2.5 py-1 text-[9px] font-black uppercase tracking-widest ${appt.status === 'Scheduled' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                            {appt.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-primary font-bold mb-4 uppercase tracking-wider">{docInfo.speciality}</p>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg">
                            <span className="material-symbols-outlined text-[16px] text-slate-400">schedule</span>
                            <span className="font-semibold">{appt.time}</span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2.5 px-2">
                            <span className="material-symbols-outlined text-[16px] mt-0.5 text-slate-400">medical_information</span>
                            <span className="line-clamp-2 font-medium text-slate-700 dark:text-slate-300">{appt.reason}</span>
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 duration-400 max-h-[95vh] md:max-h-[85vh]">
            
            {/* Left side: Doctor Summary (hidden on small screens) */}
            <div className="hidden md:flex flex-col bg-slate-50 dark:bg-slate-800/40 w-1/3 p-10 border-r border-slate-200 dark:border-slate-700 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 rounded-bl-full pointer-events-none blur-3xl" />
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 relative z-10">Appointment Details</h3>
              <div className="relative z-10 mb-6">
                <img src={selectedDoctor.image} alt={selectedDoctor.name} className="w-28 h-28 bg-white dark:bg-slate-700 rounded-3xl mb-6 shadow-xl border border-slate-200 dark:border-slate-600 object-cover" />
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 leading-tight">{selectedDoctor.name}</h2>
                <p className="text-primary font-bold text-sm tracking-wide">{selectedDoctor.speciality}</p>
              </div>
              
              <div className="space-y-5 text-sm mt-auto relative z-10 border-t border-slate-200 dark:border-slate-700 pt-8">
                <div className="flex items-start gap-4 text-slate-600 dark:text-slate-400">
                  <span className="material-symbols-outlined text-xl text-primary/60">school</span>
                  <span className="font-medium text-xs leading-relaxed">{selectedDoctor.almaMater}</span>
                </div>
                <div className="flex items-start gap-4 text-slate-600 dark:text-slate-400">
                  <span className="material-symbols-outlined text-xl text-primary/60">local_hospital</span>
                  <span className="font-medium text-xs leading-relaxed">{selectedDoctor.hospital}</span>
                </div>
              </div>
            </div>

            {/* Right side: Booking Form & Calendar */}
            <div className="flex-1 flex flex-col p-8 sm:p-12 overflow-y-auto">
              <div className="flex items-center justify-between mb-10 pb-6 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-xl">
                    <span className="material-symbols-outlined text-primary text-2xl">event_upcoming</span>
                  </div>
                  {isBookingSuccess ? 'Success!' : 'Schedule Visit'}
                </h2>
                <button onClick={() => setSelectedDoctor(null)} className="w-10 h-10 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-full transition-all hover:rotate-90">
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>

              {isBookingSuccess ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-500 py-12">
                  <div className="w-28 h-28 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mb-8 border-4 border-white dark:border-slate-900 shadow-2xl shadow-emerald-500/10">
                    <span className="material-symbols-outlined text-6xl text-emerald-500">verified</span>
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">Booking Confirmed</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-10 text-[15px] leading-relaxed">
                    Your session with <strong className="text-slate-700 dark:text-slate-300">{selectedDoctor.name}</strong> is scheduled for <strong className="text-slate-700 dark:text-slate-300">{new Date(`${bookingForm.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</strong> at <strong className="text-slate-700 dark:text-slate-300">{bookingForm.time}</strong>.
                  </p>
                  <button 
                    onClick={() => {
                      setSelectedDoctor(null);
                      setActiveTab('my_appointments');
                      setScheduleView('upcoming');
                    }}
                    className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-10 py-4 rounded-2xl font-black hover:opacity-90 transition-all shadow-2xl text-sm"
                  >
                    View My Schedule
                  </button>
                </div>
              ) : (
                <>
                  {errorMessage && (
                    <div className="mb-8 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-2xl text-red-600 dark:text-red-400 text-sm font-bold flex items-center gap-3">
                      <span className="material-symbols-outlined">error</span>
                      {errorMessage}
                    </div>
                  )}

                  <form onSubmit={handleBookSubmit} className="space-y-10">
                
                {/* 1. Select Date */}
                <div>
                  <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 mb-5 flex items-center gap-3 uppercase tracking-[0.2em]">
                    <span className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center text-xs shadow-lg shadow-primary/20 font-black">01</span>
                    Select Date
                  </h3>
                  <div className="bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 md:p-8">
                    <div className="flex items-center justify-between mb-6 px-2">
                      <button type="button" onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1))} className="p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-all shadow-sm"><span className="material-symbols-outlined text-slate-600 dark:text-slate-300">chevron_left</span></button>
                      <span className="font-black text-slate-800 dark:text-slate-100 tracking-tight">{selectedMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                      <button type="button" onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1))} className="p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-all shadow-sm"><span className="material-symbols-outlined text-slate-600 dark:text-slate-300">chevron_right</span></button>
                    </div>
                    <div className="grid grid-cols-7 gap-2 text-center mb-4">
                      {WEEKDAY_LABELS.map(l => <span key={l} className="text-[10px] font-black text-slate-400 uppercase">{l}</span>)}
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {calendarDays.map(day => (
                        <button
                          key={day.iso}
                          type="button"
                          onClick={() => setBookingForm(p => ({...p, date: day.iso}))}
                          className={`h-11 text-sm rounded-xl flex items-center justify-center transition-all ${
                            bookingForm.date === day.iso 
                              ? 'bg-primary text-white font-black shadow-xl shadow-primary/20 ring-4 ring-primary/10' 
                              : day.inCurrentMonth ? 'text-slate-700 dark:text-slate-300 font-bold hover:bg-white dark:hover:bg-slate-700 hover:shadow-md border border-transparent hover:border-slate-200 dark:hover:border-slate-600' : 'text-slate-300 dark:text-slate-600'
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
                  <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 mb-5 flex items-center gap-3 uppercase tracking-[0.2em]">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shadow-lg transition-all font-black ${bookingForm.date ? 'bg-primary text-white shadow-primary/20' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>02</span>
                    Select Time
                  </h3>
                  <div className={`grid grid-cols-2 md:grid-cols-3 gap-4 transition-all ${!bookingForm.date ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
                    {TIME_SLOTS.map(time => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setBookingForm(p => ({...p, time}))}
                        className={`py-4 rounded-2xl text-xs font-black transition-all border-2 ${
                          bookingForm.time === time 
                            ? 'bg-primary border-primary text-white shadow-xl shadow-primary/20' 
                            : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-primary/30 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Patient Details */}
                <div className={`animate-in fade-in duration-500 ${(!bookingForm.date || !bookingForm.time) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
                  <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 mb-5 flex items-center gap-3 uppercase tracking-[0.2em]">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shadow-lg transition-all font-black ${bookingForm.date && bookingForm.time ? 'bg-primary text-white shadow-primary/20' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>03</span>
                    Clinical Details
                  </h3>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-2 ml-1 uppercase tracking-widest">Patient Name</label>
                      <input 
                        type="text" 
                        required
                        className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-6 py-4 text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all font-bold text-sm"
                        value={bookingForm.patientName}
                        onChange={e => setBookingForm(p => ({...p, patientName: e.target.value}))}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-2 ml-1 uppercase tracking-widest">Reason for Consultation</label>
                      <textarea 
                        required
                        placeholder="Briefly describe your symptoms or concern..."
                        className="w-full min-h-[140px] resize-none bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-6 py-5 text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all text-sm leading-relaxed font-medium"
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
                  className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black py-5 rounded-3xl shadow-2xl hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-30 disabled:pointer-events-none mt-4 text-sm"
                >
                  {isSubmitting ? (
                    <><div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div> Processing...</>
                  ) : (
                    <><span className="material-symbols-outlined text-xl">task_alt</span> Confirm Appointment</>
                  )}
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
