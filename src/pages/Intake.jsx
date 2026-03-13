import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Intake() {
  const [symptoms, setSymptoms] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { currentUser, apiFetch } = useAuth();

  const handleTagToggle = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSubmit = async () => {
    if (!symptoms) return alert("Please enter your symptoms.");
    if (!currentUser?.id) return alert('Please log in again.');
    
    setIsSubmitting(true);
    try {
      const resp = await apiFetch('/api/intake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ symptoms, tags: selectedTags })
      });
      if (!resp.ok) throw new Error("Failed to save intake");
      navigate('/');
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="flex-1 flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-2xl">
        <div className="bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-primary/10 rounded-3xl p-8 lg:p-12 shadow-2xl backdrop-blur-sm">
          {/* Progress Section */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-widest text-primary">Symptom Analysis</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 1 of 3</span>
            </div>
            <div className="flex gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-primary shadow-[0_0_10px_rgba(27,44,75,0.4)]"></div>
              <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-800"></div>
              <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-800"></div>
            </div>
          </div>
          
          {/* Hero Text */}
          <div className="space-y-4 mb-10">
            <h1 className="text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight">
              What symptoms are <br/><span className="text-primary">you experiencing?</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              Describe how you feel in detail. Our AI will analyze your inputs to provide preliminary guidance.
            </p>
          </div>
          
          {/* Input Area */}
          <div className="space-y-6">
            <div className="group">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 ml-1">
                Symptom Description
              </label>
              <div className="relative">
                <textarea 
                  className="w-full min-h-[180px] bg-slate-50 dark:bg-background-dark/50 border-2 border-slate-200 dark:border-primary/10 rounded-2xl p-5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-primary/50 transition-all duration-300 resize-none text-lg leading-relaxed glow-focus" 
                  placeholder="e.g. I've had a dull headache behind my eyes for 2 days, accompanied by slight nausea and sensitivity to bright light..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                ></textarea>
                <div className="absolute bottom-4 right-4 text-slate-400 dark:text-slate-600">
                  <span className="material-symbols-outlined text-xl">edit_note</span>
                </div>
              </div>
            </div>
            
            {/* Suggestions */}
            <div className="flex flex-wrap gap-2 py-2">
              {['Headache', 'Fever', 'Fatigue', 'Cough'].map(tag => (
                <span 
                  key={tag} 
                  onClick={() => handleTagToggle(tag)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
                    selectedTags.includes(tag) 
                    ? 'bg-primary text-white border-primary glow-button' 
                    : 'bg-slate-100 dark:bg-primary/5 border-slate-200 dark:border-primary/10 text-slate-600 dark:text-slate-400 hover:border-primary/40'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
            
            {/* Action Button */}
            <div className="pt-6">
              <button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="w-full group relative flex items-center justify-center h-14 bg-gradient-to-r from-primary to-[#2d436b] text-white font-bold text-lg rounded-2xl overflow-hidden transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {isSubmitting ? 'Analyzing...' : 'Continue Analysis'}
                  <span className="material-symbols-outlined">arrow_forward</span>
                </span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              </button>
              <p className="text-center mt-4 text-xs text-slate-500 dark:text-slate-500 flex items-center justify-center gap-1">
                <span className="material-symbols-outlined text-sm">lock</span>
                Your health data is encrypted and private
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
