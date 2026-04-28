import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PAGE_COPY = {
  '/': {
    title: 'Health Dashboard',
    subtitle: 'Comprehensive overview of your clinical markers and upcoming care milestones.',
  },
  '/diagnosis': {
    title: 'Symptom Analysis',
    subtitle: 'Intelligent diagnostic intake powered by clinical-grade AI reasoning.',
  },
  '/labs': {
    title: 'Lab Intelligence',
    subtitle: 'Deep-dive analysis of your diagnostic reports and biomarker trends.',
  },
  '/appointments': {
    title: 'Care Management',
    subtitle: 'Coordinate with specialists and manage your personalized health schedule.',
  },
  '/nearby': {
    title: 'Care Network',
    subtitle: 'Discover verified medical facilities and emergency care in your vicinity.',
  },
  '/trends': {
    title: 'Health Analytics',
    subtitle: 'Longitudinal patterns and predictive signals from your biometric history.',
  },
  '/profile': {
    title: 'Patient Identity',
    subtitle: 'Secure management of your clinical profile and insurance credentials.',
  },
  '/settings/security': {
    title: 'Security Center',
    subtitle: 'Advanced authentication protocols to safeguard your medical data.',
  },
  '/admin': {
    title: 'System Monitor',
    subtitle: 'Administrative oversight of encrypted data storage and clinical telemetry.',
  },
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
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || 'there';
  const todayLabel = useMemo(() => new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }), []);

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
          _parsedDate: new Date(dateCandidate),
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
        targetPath: '/appointments',
      });
    }

    if (intakes[0]) {
      items.push({
        id: `intake-${intakes[0]._id}`,
        title: 'Intake saved',
        description: 'Your latest symptom intake was stored successfully.',
        createdAt: intakes[0].createdAt,
        icon: 'ecg_heart',
        targetPath: '/diagnosis',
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
        fileName: labs[0].fileName || `lab-report-${labs[0]._id}.pdf`,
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
        apiFetch('/api/labs/history?limit=5'),
      ]);

      if (!appointmentsResp.ok || !intakeResp.ok || !labsResp.ok) {
        throw new Error('Unable to load notifications right now.');
      }

      const [appointments, intakes, labs] = await Promise.all([
        appointmentsResp.json(),
        intakeResp.json(),
        labsResp.json(),
      ]);

      setNotifications(
        buildNotifications({
          appointments: Array.isArray(appointments) ? appointments : [],
          intakes: Array.isArray(intakes) ? intakes : [],
          labs: Array.isArray(labs) ? labs : [],
        }),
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
    <header className="shell-panel sticky top-4 z-40 rounded-[28px] px-6 py-4 border-slate-50 dark:border-slate-800 shadow-sm bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">System Monitoring • {todayLabel}</p>
          <div className="mt-1 flex flex-col gap-1 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col">
              <h1 className="font-black text-2xl tracking-tight text-slate-900 dark:text-white leading-none">
                {pageCopy.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial group">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] group-focus-within:text-primary transition-colors">search</span>
            <input
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-full py-2.5 pl-10 pr-4 text-xs font-bold focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all shadow-sm"
              placeholder="Search health records..."
              type="text"
            />
          </div>

          <div className="flex items-center gap-3">
             {location.pathname !== '/' && (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-10 h-10 flex items-center justify-center bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-primary rounded-full transition-all border border-slate-100 dark:border-slate-700"
                title="Return to Dashboard"
              >
                <span className="material-symbols-outlined text-lg">grid_view</span>
              </button>
            )}

            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                aria-label="Open notifications"
                onClick={handleNotificationClick}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                  isNotificationsOpen
                    ? 'border-primary bg-primary text-white shadow-md'
                    : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                {unreadCount > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white ring-2 ring-white dark:ring-slate-900">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : null}
              </button>

              {isNotificationsOpen ? (
                <div className="surface-card absolute right-0 mt-4 w-80 p-3 z-50 animate-in fade-in zoom-in-95 duration-200 border-slate-100 dark:border-slate-800 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-800/50 px-3 pb-3 mb-2">
                    <h4 className="font-black text-[10px] uppercase tracking-widest text-slate-900 dark:text-white">Recent Activity</h4>
                    <button
                      type="button"
                      onClick={loadNotifications}
                      className="text-[9px] font-black uppercase tracking-widest text-primary hover:underline"
                    >
                      Refresh
                    </button>
                  </div>
                  <div className="max-h-80 space-y-1.5 overflow-auto scrollbar-hide py-1">
                    {isNotificationsLoading ? (
                      <div className="flex items-center justify-center py-6">
                         <div className="w-4 h-4 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                      </div>
                    ) : notificationsError ? (
                      <p className="px-3 py-4 text-[10px] font-bold text-rose-500 uppercase tracking-tight">{notificationsError}</p>
                    ) : sortedNotifications.length === 0 ? (
                      <div className="px-3 py-6 text-center">
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No alerts found</p>
                      </div>
                    ) : (
                      sortedNotifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNotificationAction(item)}
                          className="w-full p-3.5 text-left transition-all bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-transparent hover:border-primary/20 hover:bg-white dark:hover:bg-slate-800"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="w-8 h-8 shrink-0 bg-white dark:bg-slate-700 rounded-lg flex items-center justify-center shadow-sm text-primary">
                               <span className="material-symbols-outlined text-base">{item.icon}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 dark:text-white tracking-tight">{item.title}</p>
                              <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-2">{item.description}</p>
                              <p className="mt-1.5 text-[8px] font-black text-slate-400 uppercase tracking-widest">{formatRelativeTime(item.createdAt)}</p>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 rounded-full border border-slate-100 dark:border-slate-700 transition-all group"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[10px] font-black text-white shadow-md shadow-primary/10 transition-transform group-hover:scale-105">
                {currentUser?.avatarInitials || 'CA'}
              </div>
              <div className="hidden text-left lg:block">
                <p className="text-[11px] font-black text-slate-900 dark:text-white leading-none">{currentUser?.name || 'CareAI User'}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Patient</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
