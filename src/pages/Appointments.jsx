import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const DEFAULT_FORM_DATA = {
  patientName: '',
  doctorName: 'Dr. House',
  date: '',
  time: '10:00 AM',
  reason: '',
  status: 'Pending'
};

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DEPARTMENT_BY_DOCTOR = {
  'Dr. House': 'Internal Medicine',
  'Dr. Sarah Smith': 'General Medicine',
  'Dr. James Wilson': 'Cardiology',
  'Dr. Elena Rodriguez': 'Dermatology'
};

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDateLabel = (value) => {
  if (!value) {
    return '';
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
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

const getDepartment = (appointment) => {
  if (appointment.department) {
    return appointment.department;
  }

  return DEPARTMENT_BY_DOCTOR[appointment.doctorName] || 'General';
};

const parseAppointmentDate = (value) => {
  if (!value) {
    return null;
  }

  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  const parsed = new Date(isoCandidate);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

export default function Appointments() {
  const { currentUser, apiFetch } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [formData, setFormData] = useState(DEFAULT_FORM_DATA);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [scheduleView, setScheduleView] = useState('upcoming');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (currentUser?.id) {
      fetchAppointments();
    }
  }, [currentUser?.id]);

  const calendarDays = useMemo(() => buildCalendarDays(selectedMonth), [selectedMonth]);
  const availableDepartments = useMemo(() => {
    return Array.from(new Set(appointments.map((appointment) => getDepartment(appointment)))).sort();
  }, [appointments]);
  const availableDoctors = useMemo(() => {
    return Array.from(new Set(appointments.map((appointment) => appointment.doctorName).filter(Boolean))).sort();
  }, [appointments]);
  const filteredAppointments = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const searchText = searchTerm.trim().toLowerCase();

    return appointments.filter((appointment) => {
      const appointmentDate = parseAppointmentDate(appointment.date);
      const isPast = appointmentDate ? appointmentDate < today : false;
      const matchesView = scheduleView === 'past' ? isPast : !isPast;
      const matchesDepartment = departmentFilter === 'all' || getDepartment(appointment) === departmentFilter;
      const matchesDoctor = doctorFilter === 'all' || appointment.doctorName === doctorFilter;
      const matchesSearch =
        searchText.length === 0 ||
        [
          appointment.patientName,
          appointment.reason,
          appointment.doctorName,
          getDepartment(appointment),
          appointment.status
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(searchText));

      return matchesView && matchesDepartment && matchesDoctor && matchesSearch;
    });
  }, [appointments, scheduleView, departmentFilter, doctorFilter, searchTerm]);

  const fetchAppointments = async () => {
    if (!currentUser?.id) {
      return;
    }

    setIsLoading(true);

    try {
      const resp = await apiFetch('/api/appointments');
      const data = await resp.json();

      if (!resp.ok) {
        throw new Error(data.error || 'Unable to load appointments.');
      }

      if (!Array.isArray(data)) {
        throw new Error('Unexpected appointments response.');
      }

      setAppointments(data);
      setErrorMessage('');
    } catch (err) {
      console.error(err);
      setAppointments([]);
      setErrorMessage(err.message || 'Unable to load appointments right now.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value
    }));
  };

  const handleDateSelect = (isoDate) => {
    handleFieldChange('date', isoDate);
    setSuccessMessage('');
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.date) {
      setErrorMessage('Select an appointment date from the calendar before submitting.');
      return;
    }

    if (!currentUser?.id) {
      setErrorMessage('Please log in again.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to save appointment.');
      }

      setFormData((current) => ({
        ...current,
        patientName: '',
        date: '',
        reason: ''
      }));
      setSuccessMessage('Appointment booked successfully.');
      setErrorMessage('');
      await fetchAppointments();
    } catch (err) {
      console.error(err);
      setSuccessMessage('');
      setErrorMessage(err.message || 'Unable to save appointment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8 space-y-8">
      {/* Filters and Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="bg-white dark:bg-slate-800 border border-primary/10 rounded-lg flex p-1">
            <button
              type="button"
              onClick={() => setScheduleView('upcoming')}
              className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
                scheduleView === 'upcoming'
                  ? 'font-bold bg-primary text-white'
                  : 'font-medium text-slate-500 hover:text-primary'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setScheduleView('past')}
              className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
                scheduleView === 'past'
                  ? 'font-bold bg-primary text-white'
                  : 'font-medium text-slate-500 hover:text-primary'
              }`}
            >
              Past
            </button>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border border-primary/10 rounded-lg text-sm text-slate-700 dark:text-slate-300">
            <span className="material-symbols-outlined text-lg">filter_alt</span>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className="bg-transparent outline-none"
            >
              <option value="all">All Departments</option>
              {availableDepartments.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border border-primary/10 rounded-lg text-sm text-slate-700 dark:text-slate-300">
            <span className="material-symbols-outlined text-lg">star</span>
            <select
              value={doctorFilter}
              onChange={(event) => setDoctorFilter(event.target.value)}
              className="bg-transparent outline-none"
            >
              <option value="all">All Doctors</option>
              {availableDoctors.map((doctor) => (
                <option key={doctor} value={doctor}>{doctor}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="pl-10 pr-4 py-2 border-primary/10 bg-white dark:bg-slate-800 rounded-lg text-sm focus:ring-primary focus:border-primary w-64 outline-none"
              placeholder="Search appointments..."
              type="text"
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Calendar View Section */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-primary/10 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <button
                type="button"
                className="p-1 hover:bg-primary/5 rounded-full transition-colors"
                onClick={() => setSelectedMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <h3 className="font-bold text-lg text-primary dark:text-slate-100">
                {selectedMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h3>
              <button
                type="button"
                className="p-1 hover:bg-primary/5 rounded-full transition-colors"
                onClick={() => setSelectedMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
              >
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
            <div className="grid grid-cols-7 gap-y-2 text-center mb-2">
              {WEEKDAY_LABELS.map((label) => (
                <span key={label} className="text-xs font-bold text-slate-400">{label}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1">
              {calendarDays.map((day) => {
                const isSelected = day.iso === formData.date;

                return (
                  <button
                    key={day.iso}
                    type="button"
                    className={`h-10 w-full text-sm rounded-lg transition-colors ${
                      isSelected
                        ? 'font-bold bg-primary text-white shadow-md shadow-primary/20'
                        : day.inCurrentMonth
                          ? 'font-medium hover:bg-primary/5'
                          : 'text-slate-300'
                    }`}
                    onClick={() => handleDateSelect(day.iso)}
                  >
                    {day.dayOfMonth}
                  </button>
                );
              })}
            </div>
          </div>
          {/* New Appointment Form */}
          <div className="bg-primary/5 dark:bg-primary/20 rounded-xl p-6 border border-primary/10">
            <h4 className="font-bold text-primary dark:text-slate-100 mb-4">Book Appointment</h4>
            {errorMessage ? (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {errorMessage}
              </div>
            ) : null}
            {successMessage ? (
              <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {successMessage}
              </div>
            ) : null}
            <form onSubmit={handleSubmit} className="space-y-4">
              <input 
                type="text" 
                placeholder="Patient Name" 
                required
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-primary"
                value={formData.patientName}
                onChange={e => handleFieldChange('patientName', e.target.value)}
              />
              <input 
                type="text"
                readOnly
                placeholder="Select a date from the calendar"
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-primary"
                value={formatDateLabel(formData.date)}
              />
              <input 
                type="text" 
                placeholder="Reason / Symptoms" 
                required
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-primary"
                value={formData.reason}
                onChange={e => handleFieldChange('reason', e.target.value)}
              />
              <button disabled={isSubmitting} type="submit" className="w-full py-2 bg-primary text-white rounded-lg text-sm font-bold shadow-md hover:bg-primary/90 transition-all disabled:cursor-not-allowed disabled:opacity-60">
                {isSubmitting ? 'Submitting...' : 'Submit'}
              </button>
            </form>
          </div>
        </div>
        {/* Appointment List Section */}
        <div className="xl:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">{scheduleView === 'past' ? 'Past Appointments' : 'Upcoming Appointments'}</h3>
            <span className="text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">{filteredAppointments.length} Appointments</span>
          </div>
          <div className="space-y-4">
            {isLoading ? (
              <p className="text-slate-500">Loading appointments...</p>
            ) : filteredAppointments.length === 0 ? (
              <p className="text-slate-500">No appointments scheduled.</p>
            ) : (
              filteredAppointments.map(appt => (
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
