import { useState } from 'react';

export default function Widgets() {
  const [medTaken, setMedTaken] = useState(false);

  return (
    <>
      <div className="glass-card rounded-3xl p-6 shadow-sm border-l-4 border-primary">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-xl">
            <span className="material-symbols-outlined">medication</span>
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-sm">Medication Reminder</h4>
            <p className="text-xs text-slate-500">Aspirin 81mg • 10:00 AM</p>
          </div>
          <button 
            onClick={() => setMedTaken(!medTaken)}
            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center group transition-all ${
              medTaken 
                ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/30' 
                : 'border-slate-200 dark:border-slate-700 hover:bg-primary hover:border-primary'
            }`}
          >
            <span className={`material-symbols-outlined text-lg transition-opacity ${medTaken ? 'opacity-100 text-white' : 'opacity-0 group-hover:opacity-100 text-white'}`}>check</span>
          </button>
        </div>
      </div>

      <div className="bg-primary/5 dark:bg-primary/20 rounded-3xl p-8">
        <span className="material-symbols-outlined text-primary mb-4">tips_and_updates</span>
        <h4 className="font-bold mb-2">Did you know?</h4>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Walking for just 30 minutes a day can significantly reduce the risk of cardiovascular diseases.</p>
        <button 
          onClick={() => alert("Opening full health article: 'The Benefits of Walking Daily'")}
          className="mt-4 text-xs font-bold text-primary flex items-center gap-1 hover:underline"
        >
          Read more health tips <span className="material-symbols-outlined text-xs">arrow_forward</span>
        </button>
      </div>
    </>
  );
}
