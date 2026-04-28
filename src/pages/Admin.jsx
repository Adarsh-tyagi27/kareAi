import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const { apiFetch } = useAuth();
  const [summary, setSummary] = useState(null);
  const [intakeHistory, setIntakeHistory] = useState([]);
  const [labsHistory, setLabsHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const [summaryResp, intakeResp, labsResp] = await Promise.all([
          apiFetch('/api/admin/summary'),
          apiFetch('/api/intake/history?limit=10'),
          apiFetch('/api/labs/history?limit=10')
        ]);

        const [summaryData, intakeData, labsData] = await Promise.all([
          summaryResp.json(),
          intakeResp.json(),
          labsResp.json()
        ]);

        if (!summaryResp.ok) {
          throw new Error(summaryData.error || 'Unable to load storage summary.');
        }

        if (!intakeResp.ok) {
          throw new Error(intakeData.error || 'Unable to load intake history.');
        }

        if (!labsResp.ok) {
          throw new Error(labsData.error || 'Unable to load labs history.');
        }

        setSummary(summaryData);
        setIntakeHistory(intakeData);
        setLabsHistory(labsData);
      } catch (error) {
        console.error(error);
        setErrorMessage(error.message || 'Unable to load admin data.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [apiFetch]);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <section className="surface-card p-8 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="relative z-10">
          <p className="section-eyebrow">Internal Systems</p>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight mt-2">Storage Monitor</h1>
          <p className="section-copy mt-4 max-w-2xl text-slate-500 font-medium">
            Administrative oversight of clinical diagnostic records, biological markers, and scheduling telemetry across the CareAI infrastructure.
          </p>
        </div>
      </section>

      {errorMessage && (
        <div className="rounded-2xl border-2 border-rose-200/50 bg-rose-50/50 dark:bg-rose-900/10 px-6 py-4 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-3 animate-in fade-in">
          <span className="material-symbols-outlined text-lg">error</span>
          <span className="font-bold uppercase tracking-widest text-xs">{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-20">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin shadow-xl shadow-primary/20" />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { label: 'Intake Clusters', count: summary?.intakeCount, icon: 'database', color: 'indigo' },
              { label: 'Bio Lab Objects', count: summary?.labsCount, icon: 'biotech', color: 'emerald' },
              { label: 'Session Payloads', count: summary?.appointmentsCount, icon: 'event_available', color: 'primary' }
            ].map((stat) => (
              <article key={stat.label} className="surface-card p-8 border-t-4 hover:shadow-xl transition-all group" style={{ borderTopColor: `var(--${stat.color === 'indigo' ? 'primary' : stat.color === 'emerald' ? 'accent' : 'primary'})` }}>
                <div className="flex justify-between items-start mb-6">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-primary transition-colors">{stat.label}</p>
                  <span className="material-symbols-outlined text-slate-200 dark:text-slate-800 text-3xl group-hover:scale-110 transition-transform">{stat.icon}</span>
                </div>
                <p className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter">{stat.count ?? 0}</p>
              </article>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <article className="surface-card p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-3 uppercase tracking-widest">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <span className="material-symbols-outlined text-primary text-xl">history</span>
                  </div>
                  Intake Ledger
                </h2>
                <button className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline">Export CSV</button>
              </div>
              
              <div className="space-y-4">
                {intakeHistory.length === 0 ? (
                  <div className="py-10 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">No active records</p>
                  </div>
                ) : (
                  intakeHistory.map((item) => (
                    <div key={item._id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 hover:border-primary/30 transition-all group">
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm group-hover:text-primary transition-colors">{item.symptoms}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-[9px] font-black text-slate-400 border border-slate-200 dark:border-slate-800 uppercase tracking-tighter">Tags: {item.tags || 'NONE'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>

            <article className="surface-card p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-3 uppercase tracking-widest">
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <span className="material-symbols-outlined text-accent text-xl">biotech</span>
                  </div>
                  Lab Repository
                </h2>
                <button className="text-[10px] font-black uppercase tracking-widest text-accent hover:underline">Vault Logs</button>
              </div>
              
              <div className="space-y-4">
                {labsHistory.length === 0 ? (
                  <div className="py-10 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Repository empty</p>
                  </div>
                ) : (
                  labsHistory.map((item) => (
                    <div key={item._id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 hover:border-accent/30 transition-all group">
                      <div className="flex items-center gap-3">
                         <span className="material-symbols-outlined text-slate-300 dark:text-slate-700">description</span>
                         <p className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate">{item.fileName || 'Report-X.pdf'}</p>
                      </div>
                      <p className="mt-2 text-[10px] text-slate-400 font-medium truncate pl-9">MD5: {item._id.slice(0, 16)}... • Parsed</p>
                    </div>
                  ))
                )}
              </div>
            </article>
          </section>
        </>
      )}
    </div>
  );
}
