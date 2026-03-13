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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const { currentUser, apiFetch } = useAuth();

  const labResults = [
    { name: "Hemoglobin A1c", result: "5.4%", range: "4.0 - 5.6%", status: "Normal", statusColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800" },
    { name: "Vitamin D, 25-Hydroxy", result: "18 ng/mL", isAbnormal: true, range: "30 - 100 ng/mL", status: "Abnormal", statusColor: "bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400 border-rose-100 dark:border-rose-800" },
    { name: "Total Cholesterol", result: "182 mg/dL", range: "< 200 mg/dL", status: "Normal", statusColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800" },
    { name: "Creatinine", result: "0.95 mg/dL", range: "0.70 - 1.30 mg/dL", status: "Normal", statusColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800" },
    { name: "Iron, Serum", result: "95 ug/dL", range: "38 - 169 ug/dL", status: "Normal", statusColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800" }
  ];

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
          fileName: selectedFile ? selectedFile.name : 'LabReport_Oct2023.pdf',
          fileMime: selectedFile?.type || 'application/pdf',
          fileData,
          extractedData: labResults
        })
      });
      if (!resp.ok) throw new Error('Failed to save lab results');
      navigate('/');
    } catch (err) {
      console.error(err);
      alert('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2 mb-8">
        <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Report Analysis</h1>
        <p className="text-slate-500 dark:text-slate-400">Upload and parse your blood work or diagnostic results instantly.</p>
      </div>

      {/* Upload Zone */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed border-primary/30 dark:border-primary/50 p-12 transition-all hover:border-primary mb-8">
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
            onChange={(e) => setSelectedFile(e.target.files[0])}
            accept=".pdf,.jpg,.png" 
          />
          <button 
            onClick={() => fileInputRef.current.click()}
            className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:opacity-90 transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined">add</span>
            {selectedFile ? 'Change File' : 'Select Files'}
          </button>
        </div>
      </div>

      {/* Progress Section */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mb-8">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary">analytics</span>
            <span className="font-semibold">Parsing biomarkers...</span>
          </div>
          <span className="text-primary font-bold">78%</span>
        </div>
        <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-primary w-[78%] transition-all duration-500"></div>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 italic">Extracting Glucose, Cholesterol, and Vitamin D levels...</p>
      </div>

      {/* Extracted Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm mb-24">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">Extracted Results</h3>
          <div className="flex gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
              4 Normal
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
              1 Abnormal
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
              {labResults.map((test, index) => (
                <tr key={index} className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 ${index % 2 !== 0 ? 'bg-slate-50/50 dark:bg-slate-800/10' : ''}`}>
                  <td className="px-6 py-4 font-medium">{test.name}</td>
                  <td className={`px-6 py-4 ${test.isAbnormal ? 'text-red-600 font-bold' : ''}`}>{test.result}</td>
                  <td className="px-6 py-4 text-slate-500">{test.range}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${test.statusColor}`}>
                      {test.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-8 right-8 z-50">
        <button 
          onClick={handleSave}
          disabled={isSubmitting}
          className="flex items-center gap-3 bg-primary text-white px-6 py-4 rounded-full shadow-2xl hover:scale-105 transition-all active:scale-95 group disabled:opacity-50"
        >
          <span className="font-bold">{isSubmitting ? 'Saving...' : 'Confirm & Save Analysis'}</span>
          <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">send</span>
        </button>
      </div>
    </>
  );
}
