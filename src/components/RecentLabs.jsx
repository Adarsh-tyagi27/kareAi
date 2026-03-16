import { useState } from 'react';

export default function RecentLabs({ labs = [] }) {
  if (!labs || labs.length === 0) {
    return (
      <div className="glass-card p-6 border border-slate-200 dark:border-slate-800 rounded-2xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold">Recent Lab Reports</h3>
        </div>
        <div className="text-center py-12 px-4 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="material-symbols-outlined text-4xl text-slate-300 mb-3">science</span>
          <h4 className="text-slate-500 font-medium">No lab reports found</h4>
          <p className="text-sm text-slate-400 mt-1">Upload a document in the Labs tab to see AI analysis history here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 border border-slate-200 dark:border-slate-800 rounded-2xl">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">Recent Lab Reports</h3>
      </div>
      <div className="space-y-4">
        {labs.map((lab) => {
          let summary = "AI analysis saved.";
          let abnormalCount = 0;
          let parsedData = null;

          if (lab.extractedData) {
            try {
              parsedData = typeof lab.extractedData === 'string' ? JSON.parse(lab.extractedData) : lab.extractedData;
              summary = parsedData?.description || summary;
              if (parsedData?.results && Array.isArray(parsedData.results)) {
                abnormalCount = parsedData.results.filter(r => r.isAbnormal).length;
              }
            } catch (e) {
              // Ignore parse errors if data is corrupted
            }
          }

          return (
            <div key={lab._id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-500 rounded-lg shrink-0 mt-1">
                    <span className="material-symbols-outlined text-xl">description</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 line-clamp-1">{lab.fileName || 'Untitled Report'}</h4>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {new Date(lab.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                      {summary}
                    </p>
                    {abnormalCount > 0 && (
                      <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400 text-xs font-bold border border-rose-100 dark:border-rose-900/30">
                        <span className="material-symbols-outlined text-[14px]">warning</span>
                        {abnormalCount} Abnormal Biomarker{abnormalCount !== 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  <button 
                    onClick={() => {
                      const tokenStr = window.localStorage.getItem('careai.auth.session');
                      const parsed = tokenStr ? JSON.parse(tokenStr) : null;
                      fetch(`/api/labs/${lab._id}/download`, {
                        headers: { Authorization: parsed?.token ? `Bearer ${parsed.token}` : '' }
                      })
                      .then(res => res.blob())
                      .then(blob => {
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = lab.fileName || 'LabReport.txt';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                      });
                    }}
                    className="size-8 rounded-full flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors"
                    title="Download Original"
                  >
                    <span className="material-symbols-outlined text-xl">download</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
