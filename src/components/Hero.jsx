import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const formatAppointmentDateLabel = (dateValue) => {
  if (!dateValue) {
    return '';
  }

  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(`${dateValue}T00:00:00`)
    : new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return dateValue;
  }

  return parsedDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
};

export default function Hero({ nextAppointment }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || 'there';
  const appointmentMessage = nextAppointment
    ? `Your next appointment is with ${nextAppointment.doctorName || 'your doctor'} on ${formatAppointmentDateLabel(nextAppointment.date)} at ${nextAppointment.time || 'TBD'}.`
    : 'No upcoming appointments right now. Book one to stay on top of your health.';

  return (
    <section className="relative overflow-hidden rounded-3xl p-8 lg:p-12 text-white bg-gradient-to-br from-primary via-[#2d436b] to-[#1b2c4b]">
      <div className="absolute top-0 right-0 w-1/3 h-full opacity-10 pointer-events-none">
        <svg className="w-full h-full scale-150" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <path d="M44.7,-76.4C58.1,-69.2,69.2,-58.1,77.3,-44.7C85.4,-31.3,90.5,-15.7,89.5,-0.6C88.4,14.5,81.3,28.9,71.8,41.2C62.3,53.5,50.4,63.6,37.1,70.9C23.8,78.2,9,82.8,-5.5,83.8C-20,84.7,-34.2,82.1,-46.9,74.5C-59.6,66.9,-70.7,54.4,-77.8,40.3C-84.9,26.2,-87.9,10.6,-86.3,-4.5C-84.7,-19.6,-78.4,-34.2,-68.8,-46.2C-59.2,-58.2,-46.2,-67.6,-32.8,-74.8C-19.4,-82.1,-5.7,-87.2,9.3,-88.8C24.3,-90.4,31.3,-83.6,44.7,-76.4Z" fill="#FFFFFF" transform="translate(100 100)"></path>
        </svg>
      </div>
      <div className="relative z-10 max-w-2xl">
        <h1 className="text-4xl lg:text-5xl font-black tracking-tight mb-4">Good morning, {firstName}</h1>
        <p className="text-lg text-[#b8c9e6] opacity-90 mb-8">{appointmentMessage}</p>
        <button 
          onClick={() => navigate('/diagnosis')}
          className="bg-white text-primary px-8 py-4 rounded-2xl font-bold flex items-center gap-3 glow-button hover:bg-slate-50 transition-all active:scale-95"
        >
          <span className="material-symbols-outlined font-black">add_circle</span>
          Start New Diagnosis
        </button>
      </div>
    </section>
  );
}
