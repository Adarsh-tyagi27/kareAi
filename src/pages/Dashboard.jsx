import { useState, useEffect } from 'react';
import Hero from '../components/Hero';
import Vitals from '../components/Vitals';
import Consultations from '../components/Consultations';
import RecentLabs from '../components/RecentLabs';
import HealthScore from '../components/HealthScore';
import Widgets from '../components/Widgets';
import { useAuth } from '../context/AuthContext';

const parseAppointmentDateTime = (appointment) => {
  if (!appointment?.date) {
    return null;
  }

  const datePart = /^\d{4}-\d{2}-\d{2}$/.test(appointment.date)
    ? `${appointment.date}T00:00:00`
    : appointment.date;
  const baseDate = new Date(datePart);

  if (Number.isNaN(baseDate.getTime())) {
    return null;
  }

  const timeText = (appointment.time || '').trim();
  const timeMatch = timeText.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

  if (timeMatch) {
    let hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    const meridiem = timeMatch[3].toUpperCase();

    if (meridiem === 'PM' && hours < 12) {
      hours += 12;
    }
    if (meridiem === 'AM' && hours === 12) {
      hours = 0;
    }

    baseDate.setHours(hours, minutes, 0, 0);
  } else {
    baseDate.setHours(23, 59, 59, 0);
  }

  return baseDate;
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const { currentUser, apiFetch } = useAuth();

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!currentUser?.id) {
        return;
      }

      try {
        const [dashboardResp, appointmentsResp] = await Promise.all([
          apiFetch('/api/dashboard'),
          apiFetch('/api/appointments')
        ]);

        if (!dashboardResp.ok || !appointmentsResp.ok) {
          return;
        }

        const [dashboardResult, appointmentsResult] = await Promise.all([
          dashboardResp.json(),
          appointmentsResp.json()
        ]);

        const now = new Date();
        const nextAppointment = (Array.isArray(appointmentsResult) ? appointmentsResult : [])
          .map((appointment) => ({
            ...appointment,
            parsedDateTime: parseAppointmentDateTime(appointment)
          }))
          .filter((appointment) => appointment.parsedDateTime && appointment.parsedDateTime >= now)
          .sort((a, b) => a.parsedDateTime - b.parsedDateTime)[0] || null;

        setData({
          ...dashboardResult,
          appointments: appointmentsResult || [],
          nextAppointment
        });
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      }
    };
    fetchDashboardData();
  }, [currentUser?.id, apiFetch]);
  return (
    <>
      <Hero nextAppointment={data?.nextAppointment || null} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Vitals intakes={data?.recentIntakes || []} profile={data?.profile} />
          <Consultations appointments={data?.appointments || []} />
          <RecentLabs labs={data?.recentLabs || []} />
        </div>
        <div className="space-y-8">
          <HealthScore profile={data?.profile} appointments={data?.appointments || []} />
          <Widgets profile={data?.profile} />
        </div>
      </div>
    </>
  );
}
