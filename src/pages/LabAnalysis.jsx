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
          // Sending the combined object here so history/dashboard can read it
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
    <>
      <div className="flex flex-col gap-2 mb-8">
        <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Report Analysis</h1>
        <p className="text-slate-500 dark:text-slate-400">Upload and parse your blood work or diagnostic results instantly.</p>
      </div>

      {/* Upload Zone */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed border-primary/30 dark:border-primary/50 p-12 transition-all hover:border-primary mb-8 relative overflow-hidden">
        
        {/* Loading Overlay */}
        {isAnalyzing && (
          <div className="absolute inset-0 bg-white/85 dark:bg-slate-900/85 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 shadow-lg" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white animate-pulse">Our AI is analyzing your report...</h3>
            <p className="text-sm text-slate-500 mt-1 font-medium">Extracting biomarkers and generating insights</p>
          </div>
        )}

        <div className="flex flex-col items-center text-center gap-6">
          <div className="size-20 flex items-center justify-center rounded-full bg-primary/5 text-primary">
            <span className="material-symbols-outlined !text-5xl">cloud_upload</span>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">Upload Lab Report</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-sm">
              {selectedFile ? `Selected: ${selectedFile.name}` : `Drag and drop your PDF, JPG, or PNG here. Our AI will automatically extract key biomarkers.`}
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
            className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:opacity-90 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <span className="material-symbols-outlined">{selectedFile ? 'change_circle' : 'add'}</span>
            {selectedFile ? 'Change File' : 'Select Files'}
          </button>
        </div>
      </div>

      {/* AI Results Rendering */}
      {analysisResult && (
        <div className="animate-in fade-in slide-in-from-bottom-5 duration-500 space-y-6 mb-24">
          
          {/* AI Description Card */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800/80 dark:to-slate-800 border border-blue-100 dark:border-slate-700/50 rounded-xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400 flex items-center gap-2 mb-3 uppercase tracking-wider">
              <span className="material-symbols-outlined text-[18px]">psychiatry</span>
              AI Analysis Summary
            </h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {analysisResult.description}
            </p>
          </div>

          {/* Extracted Data Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">Extracted Results</h3>
              <div className="flex gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                  {currentResults.filter(r => !r.isAbnormal).length} Normal
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400">
                  {currentResults.filter(r => r.isAbnormal).length} Abnormal
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs text-slate-400 dark:text-slate-500 uppercase border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-4 font-semibold">Test Name</th>
                    <th className="px-6 py-4 font-semibold">Result</th>
                    <th className="px-6 py-4 font-semibold">Reference Range</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {currentResults.map((test, index) => (
                    <tr key={index} className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 ${index % 2 !== 0 ? 'bg-slate-50/50 dark:bg-slate-800/10' : ''}`}>
                      <td className="px-6 py-4 font-medium text-slate-800 dark:text-slate-200">{test.name}</td>
                      <td className={`px-6 py-4 ${test.isAbnormal ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-700 dark:text-slate-300'}`}>{test.result}</td>
                      <td className="px-6 py-4 text-slate-500">{test.range}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${test.isAbnormal ? 'bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400 border-rose-100 dark:border-rose-800' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800'}`}>
                          {test.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      {analysisResult && (
        <div className="fixed bottom-8 right-8 z-50 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <button 
            onClick={handleSave}
            disabled={isSubmitting}
            className="flex items-center gap-3 bg-primary text-white px-6 py-4 rounded-full shadow-2xl hover:scale-105 transition-all active:scale-95 group disabled:opacity-50"
          >
            <span className="font-bold">{isSubmitting ? 'Saving...' : 'Confirm & Save Analysis'}</span>
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">send</span>
          </button>
        </div>
      )}
    </>
  );
}
