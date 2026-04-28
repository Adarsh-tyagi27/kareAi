export default function RecentLabs({ labs = [] }) {
  if (!labs || labs.length === 0) {
    return (
      <section className="surface-card p-5 sm:p-6 lg:p-8">
        <p className="section-eyebrow">Lab history</p>
        <h3 className="section-title mt-1.5">Recent lab reports</h3>
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 px-6 py-12 text-center bg-slate-50/50 dark:bg-slate-800/20">
          <div className="relative mb-4">
            <div className="absolute inset-0 bg-primary/10 rounded-full blur-xl" />
            <span className="material-symbols-outlined relative z-10 text-5xl text-slate-300 dark:text-slate-600">biotech</span>
          </div>
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">No lab reports found</h4>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-[240px]">
            Upload your medical documents to get AI-powered insights and track your health metrics.
          </p>
          <button 
            onClick={() => window.location.href = '/labs'}
            className="mt-6 secondary-button py-2 px-6 text-xs shadow-sm bg-white dark:bg-slate-900"
          >
            Go to Labs
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="surface-card p-5 sm:p-6 lg:p-8">
      <p className="section-eyebrow">Lab history</p>
      <h3 className="section-title mt-1.5">Recent lab reports</h3>

      <div className="mt-6 space-y-3">
        {labs.map((lab) => {
          let summary = 'AI analysis saved.';
          let abnormalCount = 0;

          if (lab.extractedData) {
            try {
              const parsedData = typeof lab.extractedData === 'string'
                ? JSON.parse(lab.extractedData)
                : lab.extractedData;
              summary = parsedData?.description || summary;
              if (Array.isArray(parsedData?.results)) {
                abnormalCount = parsedData.results.filter((result) => result.isAbnormal).length;
              }
            } catch {
              // Ignore corrupted extracted data and fall back to the default summary.
            }
          }

          return (
            <div key={lab._id} className="surface-subtle px-4 py-4 transition-all hover:border-slate-300">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <span className="material-symbols-outlined text-[20px]">description</span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-bold text-slate-900">{lab.fileName || 'Untitled report'}</h4>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {new Date(lab.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-500 line-clamp-2">{summary}</p>
                    {abnormalCount > 0 ? (
                      <div className="mt-3">
                        <span className="status-pill status-pill--danger text-[9px] px-2 py-0.5">
                          {abnormalCount} abnormal biomarker{abnormalCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>

                <button
                  onClick={() => {
                    const apiBase = import.meta.env.VITE_API_BASE || `http://${window.location.hostname}:3001`;
                    fetch(`${apiBase}/api/labs/${lab._id}/download`, {
                      credentials: 'include',
                    })
                      .then((res) => res.blob())
                      .then((blob) => {
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = lab.fileName || 'LabReport.txt';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                      });
                  }}
                  className="secondary-button self-start py-2 px-4 text-xs"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">download</span>
                  Download
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
