import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

const BODY_SYSTEMS = {
  'Cardiovascular': ['cardiac', 'heart', 'hypertension', 'blood pressure', 'chest', 'arrhythmia', 'angina'],
  'Respiratory': ['cough', 'flu', 'influenza', 'pneumonia', 'asthma', 'bronchitis', 'respiratory', 'lung'],
  'Gastrointestinal': ['gastro', 'stomach', 'nausea', 'vomiting', 'diarrhea', 'ulcer', 'gerd', 'reflux', 'appendicitis', 'bowel', 'intestinal'],
  'Neurological': ['migraine', 'headache', 'stroke', 'seizure', 'vertigo', 'neuropathy', 'neurology'],
  'Musculoskeletal': ['fracture', 'arthritis', 'back pain', 'joint', 'sprain', 'muscle', 'rheumatoid'],
  'Endocrine': ['diabetes', 'thyroid', 'hypothyroid', 'hyperthyroid', 'pcos', 'insulin', 'endocrine'],
  'Infectious': ['dengue', 'malaria', 'tuberculosis', 'infection', 'viral', 'bacterial', 'fever', 'chickenpox'],
  'Mental Health': ['depression', 'anxiety', 'panic', 'stress', 'mental', 'psychiatric', 'insomnia'],
  'Urological': ['uti', 'kidney', 'urinary', 'bladder', 'renal', 'nephro'],
  'Other': [],
};

const getBodySystem = (diseaseName) => {
  if (!diseaseName) return 'Other';
  const lower = diseaseName.toLowerCase();
  for (const [system, keywords] of Object.entries(BODY_SYSTEMS)) {
    if (system === 'Other') continue;
    if (keywords.some(kw => lower.includes(kw))) return system;
  }
  return 'Other';
};

const SYSTEM_COLORS = {
  'Cardiovascular': { bg: 'bg-red-500', light: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-600 dark:text-red-400', border: 'border-red-200 dark:border-red-800' },
  'Respiratory': { bg: 'bg-sky-500', light: 'bg-sky-50 dark:bg-sky-900/20', text: 'text-sky-600 dark:text-sky-400', border: 'border-sky-200 dark:border-sky-800' },
  'Gastrointestinal': { bg: 'bg-amber-500', light: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
  'Neurological': { bg: 'bg-purple-500', light: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800' },
  'Musculoskeletal': { bg: 'bg-orange-500', light: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800' },
  'Endocrine': { bg: 'bg-teal-500', light: 'bg-teal-50 dark:bg-teal-900/20', text: 'text-teal-600 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-800' },
  'Infectious': { bg: 'bg-green-500', light: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600 dark:text-green-400', border: 'border-green-200 dark:border-green-800' },
  'Mental Health': { bg: 'bg-indigo-500', light: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800' },
  'Urological': { bg: 'bg-cyan-500', light: 'bg-cyan-50 dark:bg-cyan-900/20', text: 'text-cyan-600 dark:text-cyan-400', border: 'border-cyan-200 dark:border-cyan-800' },
  'Other': { bg: 'bg-slate-400', light: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-500 dark:text-slate-400', border: 'border-slate-200 dark:border-slate-700' },
};

const TAG_COLORS = ['bg-primary/10 text-primary', 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400', 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'];

export default function Trends() {
  const { currentUser, apiFetch } = useAuth();
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState(90); // days

  useEffect(() => {
    const load = async () => {
      if (!currentUser?.id) return;
      setIsLoading(true);
      try {
        const resp = await apiFetch('/api/intake/history?limit=100');
        if (resp.ok) {
          const data = await resp.json();
          setRecords(data.filter(r => r.aiResult));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [currentUser?.id, apiFetch]);

  const filtered = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - timeRange);
    return records.filter(r => new Date(r.createdAt) >= cutoff);
  }, [records, timeRange]);

  const parsed = useMemo(() =>
    filtered.map(r => {
      let ai = r.aiResult;
      if (typeof ai === 'string') try { ai = JSON.parse(ai); } catch { ai = {}; }
      return {
        ...r,
        aiResult: ai,
        system: getBodySystem(ai?.predicted_disease),
        date: new Date(r.createdAt),
      };
    }).sort((a, b) => a.date - b.date),
  [filtered]);

  const systemCounts = useMemo(() => {
    const counts = {};
    for (const r of parsed) {
      counts[r.system] = (counts[r.system] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [parsed]);

  const maxCount = useMemo(() => Math.max(...systemCounts.map(([, c]) => c), 1), [systemCounts]);

  // Group by month for timeline
  const monthlyGroups = useMemo(() => {
    const groups = {};
    for (const r of parsed) {
      const key = r.date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    }
    return Object.entries(groups);
  }, [parsed]);

  // Most common condition
  const conditionCounts = useMemo(() => {
    const counts = {};
    for (const r of parsed) {
      const name = r.aiResult?.predicted_disease;
      if (name) counts[name] = (counts[name] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [parsed]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Loading your health trends...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 lg:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-4xl">trending_up</span>
            Health Trends
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Track your symptom patterns and diagnosis history over time</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[30, 60, 90].map(d => (
            <button
              key={d}
              onClick={() => setTimeRange(d)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all hover:scale-105 active:scale-95 ${timeRange === d ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary'}`}
            >
              {d}d
            </button>
          ))}
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm font-bold rounded-xl hover:bg-primary/10 hover:text-primary transition-all">
            <span className="material-symbols-outlined text-[18px]">download</span>
            Export
          </button>
        </div>
      </div>

      {parsed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-7xl mb-4">monitoring</span>
          <h2 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">No data yet</h2>
          <p className="text-slate-500 max-w-sm">Submit your symptoms using the Symptom Analysis page to start tracking your health trends here.</p>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Analyses', value: parsed.length, icon: 'analytics', color: 'text-primary' },
              { label: 'Body Systems', value: systemCounts.length, icon: 'favorite', color: 'text-rose-500' },
              { label: 'Unique Conditions', value: conditionCounts.length, icon: 'biotech', color: 'text-emerald-500' },
              { label: 'Most Recent', value: parsed.length > 0 ? parsed[parsed.length - 1].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—', icon: 'calendar_month', color: 'text-amber-500' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm">
                <span className={`material-symbols-outlined ${color} text-2xl`}>{icon}</span>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">{value}</p>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* CareAI Insights */}
          <div className="bg-gradient-to-br from-slate-900 to-[#1e293b] dark:from-primary/20 dark:to-slate-900 border border-slate-800 dark:border-primary/20 rounded-3xl p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/20 transition-all duration-1000" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center border border-primary/30">
                  <span className="material-symbols-outlined text-primary animate-pulse">psychiatry</span>
                </div>
                <h2 className="text-lg font-bold text-white">CareAI Insights</h2>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed max-w-2xl">
                Based on your last {parsed.length} health inputs, your most active body system is <span className="text-primary font-bold">{systemCounts[0]?.[0]}</span>. 
                {conditionCounts.filter(([, c]) => c > 1).length > 0 ? (
                  ` We've detected recurring patterns in ${conditionCounts.filter(([, c]) => c > 1).map(([n]) => n).join(', ')}. `
                ) : ' No major recurring conditions detected in this period. '}
                Consider sharing these trends with your primary physician during your next visit.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
                <span className="material-symbols-outlined text-primary">bar_chart</span>
                Frequency by Body System
              </h2>
              <div className="space-y-4">
                {systemCounts.map(([system, count]) => {
                  const colors = SYSTEM_COLORS[system] || SYSTEM_COLORS['Other'];
                  const pct = Math.round((count / maxCount) * 100);
                  return (
                    <div key={system} className="flex items-center gap-4 group">
                      <div className="w-32 text-right shrink-0">
                        <span className={`text-sm font-bold ${colors.text} group-hover:scale-105 transition-transform inline-block`}>{system}</span>
                      </div>
                      <div className="flex-1 bg-slate-100 dark:bg-slate-700/50 rounded-full h-8 overflow-hidden">
                        <div
                          className={`h-full ${colors.bg} rounded-full flex items-center px-4 transition-all duration-1000 ease-out shadow-inner relative`}
                          style={{ width: `${Math.max(pct, 12)}%` }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-50" />
                          <span className="text-white text-xs font-black ml-auto relative z-10">{count}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30 rounded-3xl p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-amber-500">repeat</span>
                Recurring Conditions
              </h2>
              <div className="space-y-3">
                {conditionCounts.filter(([, c]) => c > 1).length > 0 ? (
                  conditionCounts.filter(([, c]) => c > 1).map(([name, count]) => (
                    <div key={name} className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800/30 rounded-2xl p-4 flex items-center justify-between hover:shadow-md transition-all hover:scale-[1.02]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                          <span className="material-symbols-outlined text-amber-500">health_and_safety</span>
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-sm">{name}</p>
                          <p className="text-xs text-slate-500">Appeared {count} times</p>
                        </div>
                      </div>
                      <span className="text-2xl font-black text-amber-500">{count}×</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 italic text-center py-8">No major recurring conditions detected.</p>
                )}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
              <span className="material-symbols-outlined text-primary">timeline</span>
              Symptom Timeline
            </h2>
            <div className="space-y-8">
              {monthlyGroups.map(([month, entries]) => (
                <div key={month}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400 shrink-0">{month}</span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                  </div>
                  <div className="space-y-3 pl-4">
                    {entries.map((r, idx) => {
                      const colors = SYSTEM_COLORS[r.system] || SYSTEM_COLORS['Other'];
                      const tags = typeof r.tags === 'string' ? r.tags.split(',').filter(Boolean) : [];
                      return (
                        <div key={r._id || idx} className={`relative pl-6 pb-3 border-l-2 ${colors.border}`}>
                          <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-800 ${colors.bg}`} />
                          <div className={`${colors.light} border ${colors.border} rounded-2xl p-4`}>
                            <div className="flex items-start justify-between gap-3 mb-1">
                              <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-tight">
                                {r.aiResult?.predicted_disease || 'Unknown'}
                              </h4>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`text-[10px] font-black uppercase ${colors.text} ${colors.light} px-2 py-0.5 rounded-full border ${colors.border}`}>
                                  {r.system}
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                  {r.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-2 italic">"{r.symptoms}"</p>
                            {tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {tags.map((tag, i) => (
                                  <span key={i} className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TAG_COLORS[i % TAG_COLORS.length]}`}>
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
