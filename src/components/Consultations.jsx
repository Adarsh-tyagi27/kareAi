export default function Consultations() {
  const consultations = [
    {
      name: "Dr. Sarah Smith",
      specialty: "General Practitioner",
      date: "Oct 24, 2023",
      status: "Follow-up",
      statusColor: "text-amber-600 bg-amber-50 dark:bg-amber-900/20",
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDUjrXiediROjgoUYXDdAMZs4TNxUOzLwtJEomMlJBw0Wjo58SN1J4jyiAXACTwrKqlIBSIwrF_NNAjI3za5qhIbtLu0ARrHkQrhwG0PdwMZwPsv_KvmOEf4S-KDpaaVLD0E6wcdeUUXMgytyuCWqOUhmTMn0TaNgxR1CgTr7blsYLyZ28lEjsNf84M7ABWVmriMlYmN0oN0N18V1NPKoYQDYwmEgw-4s29PekKt3-bq6oeRAWdZPG6nnmZbrG2BMiuN52g0l7t6nr8"
    },
    {
      name: "Dr. James Wilson",
      specialty: "Cardiologist",
      date: "Oct 18, 2023",
      status: "Completed",
      statusColor: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20",
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDpHSt-bOzRpMIbJ1z93KOZaCQplUu-A20pJQ0eJ4rDuO7XxExH7U1Z1YRGeTgNWAm5VcltPJ8g2DoS5i3RU9KRJY2_LkcbI5Y0TPSESgjmAPv71CJmsUBkbeI0rzaQ2g8E4ygHlLqun00qAEExt9y8gxLBCSEuLOk0cmsWDKjaI7zJGN-Gy0XPyTNYxtpLNRioSmhpdBWrcNhPplqyZ3W8wqUn6vSxbRWLaVCN_BjxIK9PZXzuVH4xJXifQ30rN1YWT87hR2oITZ9a"
    },
    {
      name: "Dr. Elena Rodriguez",
      specialty: "Dermatologist",
      date: "Oct 12, 2023",
      status: "Completed",
      statusColor: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20",
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBLa0PrNZcbG0mqBKyetD8pFb2B8yGcp3gbrY-4GCiPiwaTTdZMQE8gijgfWXDzMTwBUq_P0RxrxBeFeS2DlQVobJl35_V3zflYgp0rvy6p9D2HH1b3iDVndhuGu-iHL1AHzFrrEyXr21qBQ9K1cKl3pr0dLPu5Gz88kM_cSF9r1cZ2j1jYj2ByGLrZMkvd4m_I2DNdSFOD5IvjfW5bDDf7aMBnH82NAhWlksTYMZETsd58SP8W_dhZY4ZVDDEIKfHy9Sp6h1dWm6v5"
    }
  ];

  return (
    <div>
      <h3 className="text-xl font-bold mb-6">Recent Consultations</h3>
      <div className="glass-card rounded-3xl overflow-hidden shadow-sm">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {consultations.map((consult, index) => (
            <div key={index} className="p-6 flex flex-wrap items-center gap-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden shrink-0">
                <img className="w-full h-full object-cover" alt="Doctor portrait" src={consult.img}/>
              </div>
              <div className="flex-1 min-w-[150px]">
                <p className="font-bold text-slate-900 dark:text-white">{consult.name}</p>
                <p className="text-sm text-slate-500">{consult.specialty}</p>
              </div>
              <div className="hidden md:block">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Date</p>
                <p className="text-sm font-semibold">{consult.date}</p>
              </div>
              <div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${consult.statusColor}`}>{consult.status}</span>
              </div>
              <button 
                onClick={() => alert(`Opening details for consultation with ${consult.name}...`)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary hover:text-white transition-all group"
                title="View Details"
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
