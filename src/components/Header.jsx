import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SOSButton from './SOSButton';

const PAGE_COPY = {
  '/': {
    title: 'CareAI',
    subtitle: 'Track appointments, records, and AI-assisted updates in one place.'
  },
  '/diagnosis': {
    title: 'Diagnosis Intake',
    subtitle: 'Submit symptoms and continue the guided assessment flow.'
  },
  '/labs': {
    title: 'Lab Analysis',
    subtitle: 'Review uploaded results and extracted observations.'
  },
  '/appointments': {
    title: 'Appointments',
    subtitle: 'Manage upcoming visits and book new consultations.'
  },
  '/profile': {
    title: 'Profile',
    subtitle: 'Update your account details and health preferences.'
  },
  '/admin': {
    title: 'Admin Monitor',
    subtitle: 'Inspect what is currently saved in the database for this account.'
  }
};

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, apiFetch } = useAuth();
  const pageCopy = PAGE_COPY[location.pathname] ?? PAGE_COPY['/'];
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isNotificationsLoading, setIsNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [hasSeenNotifications, setHasSeenNotifications] = useState(false);
  const notificationsRef = useRef(null);

  const unreadCount = hasSeenNotifications ? 0 : notifications.length;

  const sortedNotifications = useMemo(() => {
    return [...notifications].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [notifications]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!notificationsRef.current?.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const formatRelativeTime = (timestamp) => {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return 'Just now';
    }

    const diffMinutes = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));

    if (diffMinutes < 60) {
      return `${diffMinutes}m ago`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const buildNotifications = ({ appointments = [], intakes = [], labs = [] }) => {
    const nextAppointment = appointments
      .filter((appointment) => appointment?.date)
      .map((appointment) => {
        const dateCandidate = /^\d{4}-\d{2}-\d{2}$/.test(appointment.date)
          ? `${appointment.date}T00:00:00`
          : appointment.date;

        return {
          ...appointment,
          _parsedDate: new Date(dateCandidate)
        };
      })
      .filter((appointment) => !Number.isNaN(appointment._parsedDate.getTime()) && appointment._parsedDate >= new Date())
      .sort((a, b) => a._parsedDate - b._parsedDate)[0];

    const items = [];

    if (nextAppointment) {
      items.push({
        id: `next-appt-${nextAppointment._id}`,
        title: 'Upcoming appointment',
        description: `${nextAppointment.doctorName || 'Doctor'} on ${nextAppointment.date} at ${nextAppointment.time || 'TBD'}`,
        createdAt: nextAppointment.createdAt || new Date().toISOString(),
        icon: 'event',
        targetPath: '/appointments'
      });
    }

    if (intakes[0]) {
      items.push({
        id: `intake-${intakes[0]._id}`,
        title: 'Intake saved',
        description: 'Your latest symptom intake was stored successfully.',
        createdAt: intakes[0].createdAt,
        icon: 'ecg_heart',
        targetPath: '/diagnosis'
      });
    }

    if (labs[0]) {
      items.push({
        id: `lab-${labs[0]._id}`,
        title: 'Lab result uploaded',
        description: labs[0].fileName ? `${labs[0].fileName} is available.` : 'A new lab result is available.',
        createdAt: labs[0].createdAt,
        icon: 'biotech',
        targetPath: '/labs',
        actionType: 'download',
        downloadPath: `/api/labs/${labs[0]._id}/download`,
        fileName: labs[0].fileName || `lab-report-${labs[0]._id}.pdf`
      });
    }

    return items;
  };

  const loadNotifications = async () => {
    if (!currentUser?.id) {
      return;
    }

    setIsNotificationsLoading(true);
    setNotificationsError('');

    try {
      const [appointmentsResp, intakeResp, labsResp] = await Promise.all([
        apiFetch('/api/appointments?limit=25'),
        apiFetch('/api/intake/history?limit=5'),
        apiFetch('/api/labs/history?limit=5')
      ]);

      if (!appointmentsResp.ok || !intakeResp.ok || !labsResp.ok) {
        throw new Error('Unable to load notifications right now.');
      }

      const [appointments, intakes, labs] = await Promise.all([
        appointmentsResp.json(),
        intakeResp.json(),
        labsResp.json()
      ]);

      setNotifications(
        buildNotifications({
          appointments: Array.isArray(appointments) ? appointments : [],
          intakes: Array.isArray(intakes) ? intakes : [],
          labs: Array.isArray(labs) ? labs : []
        })
      );
    } catch (error) {
      setNotificationsError(error.message || 'Unable to load notifications right now.');
    } finally {
      setIsNotificationsLoading(false);
    }
  };

  const handleNotificationClick = async () => {
    const nextOpenState = !isNotificationsOpen;
    setIsNotificationsOpen(nextOpenState);

    if (!nextOpenState) {
      return;
    }

    await loadNotifications();
    setHasSeenNotifications(true);
  };

  const downloadFromNotification = async (item) => {
    const response = await apiFetch(item.downloadPath);

    if (!response.ok) {
      throw new Error('Unable to download this lab report right now.');
    }

    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = objectUrl;
    link.download = item.fileName || 'lab-report.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(objectUrl);
  };

  const handleNotificationAction = async (item) => {
    setIsNotificationsOpen(false);

    if (item.actionType === 'download' && item.downloadPath) {
      try {
        await downloadFromNotification(item);
      } catch (error) {
        setNotificationsError(error.message || 'Unable to complete this action.');
        setIsNotificationsOpen(true);
      }

      return;
    }

    if (item.targetPath) {
      navigate(item.targetPath);
    }
  };

  return (
    <header className="sticky top-0 z-50 px-8 py-5 flex items-center justify-between bg-[#1e293b] border-b border-white/5 shadow-2xl overflow-hidden">
      {/* Decorative background element to match Hero */}
      <div className="absolute right-[-10%] top-[-50%] w-[400px] h-[400px] bg-white/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute left-[-5%] bottom-[-20%] w-[200px] h-[200px] bg-primary/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-center gap-4 relative z-10">
        <button className="lg:hidden p-2 rounded-xl bg-white/5 text-slate-400 hover:bg-white/10 transition-colors">
          <span className="material-symbols-outlined">menu</span>
        </button>
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight leading-none mb-1">
            {pageCopy.title}
          </h2>
          <p className="text-xs font-bold text-slate-400/80 uppercase tracking-widest">
            {pageCopy.subtitle}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">search</span>
          <input 
            className="bg-slate-800 border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2 text-sm w-64 focus:ring-2 focus:ring-primary/20 focus:bg-slate-700 transition-all" 
            placeholder="Search records..." 
            type="text" 
          />
        </div>
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            aria-label="Open notifications"
            onClick={handleNotificationClick}
            className={`p-2 rounded-xl relative transition-colors ${isNotificationsOpen ? 'bg-primary text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 ? (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white rounded-full border-2 border-slate-900 text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>

          {isNotificationsOpen ? (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-700 bg-slate-800 p-3 shadow-2xl z-20">
              <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-700">
                <h4 className="text-sm font-bold text-white">Notifications</h4>
                <button
                  type="button"
                  onClick={loadNotifications}
                  className="text-xs font-semibold text-primary hover:text-blue-400 transition-colors"
                >
                  Refresh
                </button>
              </div>
              <div className="max-h-80 overflow-auto py-2 space-y-2">
                {isNotificationsLoading ? (
                  <p className="text-sm text-slate-400 px-2 py-3">Loading notifications...</p>
                ) : notificationsError ? (
                  <p className="text-sm text-red-400 px-2 py-3">{notificationsError}</p>
                ) : sortedNotifications.length === 0 ? (
                  <p className="text-sm text-slate-400 px-2 py-3">No notifications yet.</p>
                ) : (
                  sortedNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNotificationAction(item)}
                      className="w-full text-left flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-slate-700 transition-colors"
                    >
                      <span className="material-symbols-outlined text-primary text-lg mt-0.5">{item.icon}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-100">{item.title}</p>
                        <p className="text-xs text-slate-400">{item.description}</p>
                        <p className="text-[11px] text-slate-500 mt-1">{formatRelativeTime(item.createdAt)}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
        <SOSButton />
        <button
          onClick={() => navigate('/profile')}
          className="hidden sm:flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/50 px-3 py-2 hover:bg-slate-800 transition-all border-dashed"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white shadow-lg shadow-primary/20">
            {currentUser?.avatarInitials}
          </div>
          <div className="min-w-0 text-left">
            <p className="truncate text-sm font-bold text-white">{currentUser?.name}</p>
          </div>
        </button>
      </div>
    </header>
  );
}
