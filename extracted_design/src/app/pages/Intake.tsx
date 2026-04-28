import React, { useState } from "react";
import { ChevronRight, ChevronLeft, CheckCircle2, Activity, Info, FileText } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const steps = [
  { id: 1, title: "Primary Symptom", subtitle: "What brings you here today?" },
  { id: 2, title: "Duration", subtitle: "How long have you felt this way?" },
  { id: 3, title: "Severity", subtitle: "Rate your discomfort on a scale of 1-10" },
  { id: 4, title: "Summary", subtitle: "Review your intake details" }
];

const symptomsList = [
  "Headache", "Fever", "Cough", "Fatigue", "Nausea", "Joint Pain", "Shortness of Breath", "Other"
];

const durations = [
  "Less than a day", "1-3 days", "About a week", "More than a week", "A month or longer"
];

export function Intake() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    symptom: "",
    duration: "",
    severity: 5,
    notes: ""
  });

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, steps.length));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
  
  const handleComplete = () => {
    alert("Intake submitted successfully. A doctor will review this shortly.");
    setCurrentStep(1);
    setFormData({ symptom: "", duration: "", severity: 5, notes: "" });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900">Symptom Checker</h1>
        <p className="text-slate-500 mt-2">Help us understand how you're feeling so we can better assist you.</p>
      </div>

      <div className="relative">
        {/* Progress Bar */}
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-200 -translate-y-1/2 rounded-full z-0"></div>
        <div 
          className="absolute top-1/2 left-0 h-1 bg-blue-600 -translate-y-1/2 rounded-full z-0 transition-all duration-500 ease-in-out" 
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        ></div>
        
        <div className="relative z-10 flex justify-between">
          {steps.map((step) => (
            <div key={step.id} className="flex flex-col items-center gap-2">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-300 border-2 
                ${currentStep > step.id ? 'bg-blue-600 border-blue-600 text-white' : 
                  currentStep === step.id ? 'bg-white border-blue-600 text-blue-600 shadow-[0_0_0_4px_rgba(37,99,235,0.1)]' : 
                  'bg-white border-slate-200 text-slate-400'}`}
              >
                {currentStep > step.id ? <CheckCircle2 className="w-6 h-6" /> : step.id}
              </div>
              <span className={`text-xs font-semibold ${currentStep >= step.id ? 'text-slate-800' : 'text-slate-400'} hidden sm:block`}>
                {step.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative overflow-hidden min-h-[400px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-white/70 backdrop-blur-xl border border-white rounded-3xl shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)] p-8 flex flex-col"
          >
            <div className="mb-8 text-center">
              <h2 className="font-display text-2xl font-bold text-slate-900">{steps[currentStep-1].title}</h2>
              <p className="text-slate-500 mt-1">{steps[currentStep-1].subtitle}</p>
            </div>

            <div className="flex-1 overflow-y-auto">
              {currentStep === 1 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {symptomsList.map(symp => (
                    <button
                      key={symp}
                      onClick={() => setFormData({ ...formData, symptom: symp })}
                      className={`p-4 rounded-2xl border transition-all text-sm font-semibold flex flex-col items-center justify-center gap-3 h-28 ${
                        formData.symptom === symp 
                        ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-[0_4px_20px_-10px_rgba(37,99,235,0.4)]' 
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <Activity className={`w-6 h-6 ${formData.symptom === symp ? 'text-blue-500' : 'text-slate-400'}`} />
                      {symp}
                    </button>
                  ))}
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-3 max-w-md mx-auto">
                  {durations.map(dur => (
                    <button
                      key={dur}
                      onClick={() => setFormData({ ...formData, duration: dur })}
                      className={`w-full p-4 rounded-2xl border text-left transition-all font-semibold flex items-center justify-between ${
                        formData.duration === dur 
                        ? 'border-blue-500 bg-blue-50 text-blue-700' 
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                      }`}
                    >
                      {dur}
                      {formData.duration === dur && <CheckCircle2 className="w-5 h-5 text-blue-500" />}
                    </button>
                  ))}
                </div>
              )}

              {currentStep === 3 && (
                <div className="max-w-md mx-auto space-y-8 py-8">
                  <div className="text-center font-display text-5xl font-bold text-blue-600">
                    {formData.severity}
                  </div>
                  <input 
                    type="range" 
                    min="1" max="10" 
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: parseInt(e.target.value) })}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  <div className="flex justify-between text-sm font-semibold text-slate-500">
                    <span>1 (Mild)</span>
                    <span>10 (Severe)</span>
                  </div>
                  <div className="bg-blue-50 p-4 rounded-2xl flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-blue-800">
                      If you are experiencing a medical emergency, such as severe chest pain or difficulty breathing, please call emergency services immediately.
                    </p>
                  </div>
                </div>
              )}

              {currentStep === 4 && (
                <div className="max-w-md mx-auto space-y-6">
                  <div className="bg-slate-50 border border-slate-100 p-6 rounded-3xl space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                      <span className="text-slate-500 font-medium">Primary Symptom</span>
                      <span className="font-bold text-slate-900">{formData.symptom || "Not specified"}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                      <span className="text-slate-500 font-medium">Duration</span>
                      <span className="font-bold text-slate-900">{formData.duration || "Not specified"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Severity</span>
                      <span className="font-bold text-slate-900 bg-amber-100 text-amber-800 px-3 py-1 rounded-full">{formData.severity}/10</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Additional Notes (Optional)</label>
                    <textarea 
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full p-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-slate-700 resize-none h-24"
                      placeholder="Any other details you'd like to share?"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-between items-center border-t border-slate-100 pt-6">
              <button
                onClick={prevStep}
                disabled={currentStep === 1}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
                Back
              </button>
              
              {currentStep < steps.length ? (
                <button
                  onClick={nextStep}
                  disabled={(currentStep === 1 && !formData.symptom) || (currentStep === 2 && !formData.duration)}
                  className="flex items-center gap-2 px-8 py-3 rounded-2xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-200/50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                  <ChevronRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  onClick={handleComplete}
                  className="flex items-center gap-2 px-8 py-3 rounded-2xl font-bold bg-emerald-500 text-white hover:bg-emerald-600 transition-colors shadow-md shadow-emerald-200/50"
                >
                  <FileText className="w-5 h-5" />
                  Submit Intake
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
