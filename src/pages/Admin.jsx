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
    <div className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">Data Storage Monitor</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Live view of what is currently saved for your account in the backend SQLite database.
        </p>
      </section>

      {errorMessage ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-slate-500">Loading storage data...</p>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-primary/10 bg-primary/5 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-primary/80">Intake Records</p>
              <p className="mt-3 text-3xl font-black text-primary">{summary?.intakeCount ?? 0}</p>
            </article>
            <article className="rounded-2xl border border-primary/10 bg-primary/5 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-primary/80">Lab Reports</p>
              <p className="mt-3 text-3xl font-black text-primary">{summary?.labsCount ?? 0}</p>
            </article>
            <article className="rounded-2xl border border-primary/10 bg-primary/5 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-primary/80">Appointments</p>
              <p className="mt-3 text-3xl font-black text-primary">{summary?.appointmentsCount ?? 0}</p>
            </article>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Recent Intakes</h2>
              <div className="mt-4 space-y-3">
                {intakeHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">No intake records saved yet.</p>
                ) : (
                  intakeHistory.map((item) => (
                    <div key={item._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-800/60">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{item.symptoms}</p>
                      <p className="mt-1 text-xs text-slate-500">Tags: {item.tags || 'None'}</p>
                    </div>
                  ))
                )}
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Recent Labs</h2>
              <div className="mt-4 space-y-3">
                {labsHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">No lab records saved yet.</p>
                ) : (
                  labsHistory.map((item) => (
                    <div key={item._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-800/60">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{item.fileName || 'Untitled report'}</p>
                      <p className="mt-1 text-xs text-slate-500 truncate">Payload: {item.extractedData}</p>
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
