export default function Vitals() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold">Key Vitals</h3>
        <button 
          onClick={() => alert("Loading detailed vitals history... Module coming soon.")}
          className="text-sm font-semibold text-primary/70 hover:text-primary"
        >View Detailed History</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Blood Pressure */}
        <div className="glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-lg">
              <span className="material-symbols-outlined">blood_pressure</span>
            </div>
            <span className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">Normal</span>
          </div>
          <div className="mb-4">
            <p className="text-slate-500 text-sm font-medium">Blood Pressure</p>
            <h4 className="text-2xl font-extrabold">120/80 <span className="text-sm font-normal text-slate-400">mmHg</span></h4>
          </div>
          <div className="h-12 bg-gradient-to-t from-red-500/10 to-transparent rounded-lg flex items-end gap-1 px-1">
            <div className="flex-1 bg-red-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-2/3 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-1/3 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-red-400 h-1/2 rounded-t-sm"></div>
          </div>
        </div>

        {/* Heart Rate */}
        <div className="glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-lg">
              <span className="material-symbols-outlined">favorite</span>
            </div>
            <span className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">Optimal</span>
          </div>
          <div className="mb-4">
            <p className="text-slate-500 text-sm font-medium">Heart Rate</p>
            <h4 className="text-2xl font-extrabold">72 <span className="text-sm font-normal text-slate-400">bpm</span></h4>
          </div>
          <div className="h-12 bg-gradient-to-t from-blue-500/10 to-transparent rounded-lg flex items-end gap-1 px-1">
            <div className="flex-1 bg-blue-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-blue-400 h-2/3 rounded-t-sm"></div>
          </div>
        </div>

        {/* SpO2 */}
        <div className="glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-teal-50 dark:bg-teal-900/20 text-teal-500 rounded-lg">
              <span className="material-symbols-outlined">air</span>
            </div>
            <span className="text-xs font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">Normal</span>
          </div>
          <div className="mb-4">
            <p className="text-slate-500 text-sm font-medium">Oxygen Level</p>
            <h4 className="text-2xl font-extrabold">98 <span className="text-sm font-normal text-slate-400">%</span></h4>
          </div>
          <div className="h-12 bg-gradient-to-t from-teal-500/10 to-transparent rounded-lg flex items-end gap-1 px-1">
            <div className="flex-1 bg-teal-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-3/4 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-1/2 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-2/3 rounded-t-sm"></div>
            <div className="flex-1 bg-teal-400 h-3/4 rounded-t-sm"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
