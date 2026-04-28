import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const readFileAsBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = content.indexOf(',');
      resolve(commaIndex >= 0 ? content.slice(commaIndex + 1) : content);
    };

    reader.onerror = () => {
      reject(new Error('Failed to read uploaded file.'));
    };

    reader.readAsDataURL(file);
  });

export default function LabAnalysis() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(() => {
    const saved = window.sessionStorage.getItem('careai_last_lab_result');
    return saved ? JSON.parse(saved) : null;
  }); // Will hold { description, results: [] }
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const { currentUser, apiFetch } = useAuth();
  
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setSelectedFile(file);
    setAnalysisResult(null);
    window.sessionStorage.removeItem('careai_last_lab_result');
    setIsAnalyzing(true);
    
    try {
      const fileData = await readFileAsBase64(file);
      const resp = await apiFetch('/api/labs/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileMime: file.type || 'application/pdf',
          fileData,
        })
      });
      
      if (!resp.ok) throw new Error('AI Analysis failed.');
      
      const data = await resp.json();
      setAnalysisResult(data);
      window.sessionStorage.setItem('careai_last_lab_result', JSON.stringify(data));
    } catch (err) {
      console.error(err);
      alert('Failed to analyze the document. Please ensure your Gemini API key is active and configured correctly.');
      setSelectedFile(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!currentUser?.id) {
      alert('Please log in again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const fileData = selectedFile ? await readFileAsBase64(selectedFile) : '';

      const resp = await apiFetch('/api/labs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fileName: selectedFile ? selectedFile.name : 'LabReport.pdf',
          fileMime: selectedFile?.type || 'application/pdf',
          fileData,
          extractedData: analysisResult
        })
      });
      if (!resp.ok) throw new Error('Failed to save lab results');
      window.sessionStorage.removeItem('careai_last_lab_result');
      navigate('/');
    } catch (err) {
      console.error(err);
      alert('An error occurred while saving.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentResults = analysisResult?.results || [];

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      
      {/* Header */}
      <div className="flex flex-col gap-2">
        <p className="section-eyebrow">Diagnostic Intelligence</p>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Report Analysis</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium max-w-2xl">
          Instantly transform complex clinical documents into clear, actionable health insights using advanced biomarker extraction.
        </p>
      </div>

      {/* Upload Zone */}
      <div className="surface-card border-2 border-dashed border-slate-200 dark:border-slate-800 p-10 sm:p-20 transition-all hover:border-primary/50 group relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none group-hover:bg-primary/10 transition-colors" />
        
        {/* Loading Overlay */}
        {isAnalyzing && (
          <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md z-10 flex flex-col items-center justify-center animate-in fade-in">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin shadow-2xl shadow-primary/20" />
              <div className="absolute inset-0 flex items-center justify-center">
                 <span className="material-symbols-outlined text-primary text-2xl animate-pulse">psychiatry</span>
              </div>
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-8 tracking-tight">Processing Biomarkers...</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-bold uppercase tracking-widest animate-pulse">Gemini AI is reading your records</p>
          </div>
        )}

        <div className="flex flex-col items-center text-center gap-8 relative z-10">
          <div className="w-24 h-24 flex items-center justify-center rounded-[32px] bg-slate-50 dark:bg-slate-800 text-primary shadow-inner border border-slate-100 dark:border-slate-700 group-hover:scale-110 transition-transform duration-500">
            <span className="material-symbols-outlined !text-5xl">upload_file</span>
          </div>
          <div className="space-y-3">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {selectedFile ? 'Ready for Analysis' : 'Upload Diagnostic Data'}
            </h3>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest max-w-xs mx-auto leading-relaxed">
              {selectedFile ? `File: ${selectedFile.name}` : `PDF, JPEG, or PNG reports supported up to 10MB.`}
            </p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange}
            accept=".pdf,.jpg,.png,.jpeg" 
          />
          <button 
            onClick={() => fileInputRef.current.click()}
            disabled={isAnalyzing}
            className="bg-slate-900 dark:bg-primary text-white px-10 py-4 rounded-2xl font-black hover:opacity-90 transition-all flex items-center gap-3 disabled:opacity-50 shadow-2xl shadow-primary/20 group-active:scale-95 text-xs uppercase tracking-widest"
          >
            <span className="material-symbols-outlined text-xl">{selectedFile ? 'sync_alt' : 'add_circle'}</span>
            {selectedFile ? 'Replace Document' : 'Browse Local Files'}
          </button>
        </div>
      </div>

      {/* AI Results Rendering */}
      {analysisResult && (
        <div className="animate-in fade-in slide-in-from-bottom-5 duration-500 space-y-8 mb-32">
          
          {/* AI Description Card */}
          <div className="bg-primary/5 dark:bg-primary/10 border-2 border-primary/10 dark:border-primary/20 rounded-3xl p-8 shadow-sm relative overflow-hidden group">
            <div className="absolute -top-4 -left-4 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <span className="material-symbols-outlined text-8xl">clinical_notes</span>
            </div>
            <h3 className="text-[11px] font-black text-primary flex items-center gap-2 mb-4 uppercase tracking-[0.2em] relative z-10">
              <div className="p-1.5 bg-primary/20 rounded-lg">
                <span className="material-symbols-outlined text-[18px]">neurology</span>
              </div>
              CareAI Interpretation
            </h3>
            <p className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-relaxed relative z-10">
              {analysisResult.description}
            </p>
          </div>

          {/* Extracted Data Table */}
          <div className="surface-card rounded-3xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 gap-4">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-[0.15em] text-[11px]">Structured Biomarkers</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">Extracted data points from your document</p>
              </div>
              <div className="flex gap-3">
                <span className="inline-flex items-center px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/50">
                  {currentResults.filter(r => !r.isAbnormal).length} Optimal
                </span>
                <span className="inline-flex items-center px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 border border-rose-100 dark:border-rose-800/50">
                  {currentResults.filter(r => r.isAbnormal).length} Critical
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                    <th className="px-8 py-5 font-black">Biomarker</th>
                    <th className="px-8 py-5 font-black">Measured Value</th>
                    <th className="px-8 py-5 font-black">Clinical Range</th>
                    <th className="px-8 py-5 font-black">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                  {currentResults.map((test, index) => (
                    <tr key={index} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group`}>
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{test.name}</span>
                          <span className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">Diagnostic Test</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className={`text-sm font-black ${test.isAbnormal ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                          {test.result}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-500 font-mono tracking-tight">{test.range}</span>
                      </td>
                      <td className="px-8 py-5">
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${test.isAbnormal ? 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800/50' : 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50'}`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${test.isAbnormal ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
                          {test.status}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Action Footer */}
      {analysisResult && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-5xl animate-in slide-in-from-bottom-10 duration-500">
          <div className="surface-card bg-slate-900/90 dark:bg-white/95 backdrop-blur-xl border border-white/10 dark:border-slate-200 p-5 flex items-center justify-between shadow-2xl rounded-[32px]">
            <div className="hidden md:flex items-center gap-4 px-4">
              <div className="p-2 bg-primary rounded-xl text-white">
                <span className="material-symbols-outlined text-sm">auto_awesome</span>
              </div>
              <div>
                <p className="text-[10px] font-black text-white dark:text-slate-400 uppercase tracking-widest">Analysis Ready</p>
                <p className="text-xs text-white/60 dark:text-slate-500 font-medium">Verify results before clinical storage.</p>
              </div>
            </div>
            
            <div className="flex gap-3 w-full md:w-auto">
              <button 
                onClick={() => {
                  setSelectedFile(null);
                  setAnalysisResult(null);
                  window.sessionStorage.removeItem('careai_last_lab_result');
                }}
                className="flex-1 md:flex-initial px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest text-white dark:text-slate-600 hover:bg-white/10 dark:hover:bg-slate-100 transition-all border border-white/10 dark:border-slate-200"
              >
                Discard
              </button>
              <button 
                onClick={handleSave}
                disabled={isSubmitting}
                className="flex-1 md:flex-initial flex items-center justify-center gap-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span className="material-symbols-outlined text-sm">cloud_sync</span>
                )}
                {isSubmitting ? 'Syncing...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
