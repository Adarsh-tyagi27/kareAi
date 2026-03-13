import { useState, useEffect } from 'react';
import Hero from '../components/Hero';
import Vitals from '../components/Vitals';
import Consultations from '../components/Consultations';
import HealthScore from '../components/HealthScore';
import Widgets from '../components/Widgets';

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const resp = await fetch(`http://${window.location.hostname}:3001/api/dashboard`);
        if (resp.ok) {
          const result = await resp.json();
          setData(result);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      }
    };
    fetchDashboardData();
  }, []);
  return (
    <>
      <Hero />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Vitals intakes={data?.recentIntakes || []} />
          <Consultations />
        </div>
        <div className="space-y-8">
          <HealthScore score={data?.healthScore || 85} />
          <Widgets />
        </div>
      </div>
    </>
  );
}
