import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { generateDoctorRecommendations } from '../data/doctors';

const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM', '06:30 PM'];
const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const buildCalendarDays = (monthDate) => {
  const startOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const endOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  const calendarStart = new Date(startOfMonth);
  calendarStart.setDate(startOfMonth.getDate() - startOfMonth.getDay());
  const calendarEnd = new Date(endOfMonth);
  calendarEnd.setDate(endOfMonth.getDate() + (6 - endOfMonth.getDay()));

  const days = [];
  const cursor = new Date(calendarStart);

  while (cursor <= calendarEnd) {
    days.push({
      iso: formatDateInput(cursor),
      dayOfMonth: cursor.getDate(),
      inCurrentMonth: cursor.getMonth() === monthDate.getMonth()
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
};

export default function Intake() {
  const [symptoms, setSymptoms] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(() => {
    const saved = window.sessionStorage.getItem('careai_last_intake_result');
    return saved ? JSON.parse(saved) : null;
  });
  const [randomDoctors, setRandomDoctors] = useState(() => {
    const saved = window.sessionStorage.getItem('careai_last_intake_doctors');
    return saved ? JSON.parse(saved) : [];
  });
  const [escalation, setEscalation] = useState(() => {
    const saved = window.sessionStorage.getItem('careai_last_escalation');
    return saved ? JSON.parse(saved) : null;
  });
  const [ragSources, setRagSources] = useState(() => {
    const saved = window.sessionStorage.getItem('careai_last_rag_sources');
    return saved ? JSON.parse(saved) : [];
  });
  const [followUp, setFollowUp] = useState(() => {
    const saved = window.sessionStorage.getItem('careai_last_follow_up');
    return saved ? JSON.parse(saved) : null;
  });
  const [showCriticalAlert, setShowCriticalAlert] = useState(false);
  const { currentUser, apiFetch } = useAuth();

  // Booking Modal State
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [bookingForm, setBookingForm] = useState({ date: '', time: '', patientName: '', reason: '' });
  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);
  const [bookingErrorMessage, setBookingErrorMessage] = useState('');

  const [isBookingSuccess, setIsBookingSuccess] = useState(false);
  const calendarDays = useMemo(() => buildCalendarDays(selectedMonth), [selectedMonth]);

  // Load the most recent historical analysis on mount
  useEffect(() => {
    const fetchLatestIntake = async () => {
      if (!currentUser?.id) return;
      try {
        const resp = await apiFetch('/api/intake/history?limit=10');
        if (resp.ok) {
          const records = await resp.json();
          if (records && Array.isArray(records)) {
             // We only show history containing valid AI results
             const validHistory = records.filter(r => r.aiResult);
             setHistoryRecords(validHistory);
          }
        }
      } catch (e) {
        console.error("Failed to load intake history:", e);
      }
    };
    fetchLatestIntake();
  }, [currentUser?.id, apiFetch]);

  const handleTagToggle = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSymptomSubmit = async () => {
    if (!symptoms) return alert("Please enter your symptoms.");
    if (!currentUser?.id) return alert('Please log in again.');

    setIsSubmitting(true);
    try {
      const resp = await apiFetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms, tags: selectedTags })
      });

      if (!resp.ok) throw new Error("Failed to process symptom analysis.");
      const data = await resp.json();

      if (data.aiResult) {
        setAnalysisResult(data.aiResult);
        const docs = generateDoctorRecommendations(data.aiResult.recommended_specialist);
        setRandomDoctors(docs);
        window.sessionStorage.setItem('careai_last_intake_result', JSON.stringify(data.aiResult));
        window.sessionStorage.setItem('careai_last_intake_doctors', JSON.stringify(docs));

        if (data.escalation) {
          setEscalation(data.escalation);
          setShowCriticalAlert(true);
          window.sessionStorage.setItem('careai_last_escalation', JSON.stringify(data.escalation));
        } else {
          setEscalation(null);
          window.sessionStorage.removeItem('careai_last_escalation');
        }
        if (data.ragSources?.length) {
          setRagSources(data.ragSources);
          window.sessionStorage.setItem('careai_last_rag_sources', JSON.stringify(data.ragSources));
        }
        if (data.followUp) {
          setFollowUp(data.followUp);
          window.sessionStorage.setItem('careai_last_follow_up', JSON.stringify(data.followUp));
        } else {
          setFollowUp(null);
          window.sessionStorage.removeItem('careai_last_follow_up');
        }
      } else {
        alert("Symptoms received, but AI analysis failed in the backend.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred during backend analysis.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearAnalysis = () => {
    setAnalysisResult(null);
    setRandomDoctors([]);
    setEscalation(null);
    setRagSources([]);
    setFollowUp(null);
    setShowCriticalAlert(false);
    window.sessionStorage.removeItem('careai_last_intake_result');
    window.sessionStorage.removeItem('careai_last_intake_doctors');
    window.sessionStorage.removeItem('careai_last_escalation');
    window.sessionStorage.removeItem('careai_last_rag_sources');
    window.sessionStorage.removeItem('careai_last_follow_up');
  };

  const handleOpenBookingModal = (doctor) => {
    setSelectedDoctor(doctor);
    setIsBookingSuccess(false);
    setBookingForm({
      date: '',
      time: '',
      patientName: currentUser?.name || '',
      reason: analysisResult?.predicted_disease || 'Follow-up Consultation'
    });
    setBookingErrorMessage('');
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!bookingForm.date) return setBookingErrorMessage('Please select a date.');
    if (!bookingForm.time) return setBookingErrorMessage('Please select a time slot.');
    if (!bookingForm.patientName || !bookingForm.reason) return setBookingErrorMessage('Please fill out all details.');

    setIsBookingSubmitting(true);
    setBookingErrorMessage('');
    
    try {
      const response = await apiFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: bookingForm.patientName,
          doctorName: selectedDoctor.name,
          date: bookingForm.date,
          time: bookingForm.time,
          reason: bookingForm.reason,
          status: 'Scheduled'
        })
      });
      if (!response.ok) throw new Error('Unable to save appointment.');
      
      setIsBookingSuccess(true);
    } catch (err) {
      setBookingErrorMessage(err.message || 'Unable to save appointment.');
    } finally {
      setIsBookingSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 lg:p-6 animate-in fade-in duration-500">
      <div className="w-full max-w-3xl">
        <div className="bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-primary/10 rounded-[var(--radius-panel)] p-6 lg:p-10 shadow-xl backdrop-blur-sm relative overflow-hidden">

          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none" />

          {/* LOADING STATE */}
          {isSubmitting ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-8 animate-in fade-in zoom-in-95 duration-500 relative z-10">
              <div className="relative">
                <div className="absolute inset-0 border-4 border-primary/20 rounded-full animate-[spin_3s_linear_infinite]"></div>
                <div className="absolute inset-2 border-4 border-t-primary border-l-primary border-b-transparent border-r-transparent rounded-full animate-spin flex items-center justify-center"></div>
                <div className="w-28 h-28 bg-gradient-to-br from-primary/10 to-transparent rounded-full flex items-center justify-center backdrop-blur-sm border border-primary/20 shadow-lg shadow-primary/10">
                  <span className="material-symbols-outlined text-4xl text-primary animate-pulse">psychiatry</span>
                </div>
              </div>
              
              <div className="text-center space-y-3">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2">
                  CareAI is analyzing
                  <div className="flex gap-1 items-end h-full pb-1">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce delay-100"></span>
                    <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce delay-200"></span>
                  </div>
                </h3>
                <div className="h-6 overflow-hidden">
                  <div className="text-slate-500 dark:text-slate-400 text-[15px] flex flex-col animate-[scroll-up_4s_ease-in-out_infinite]">
                    <span className="h-6 flex items-center justify-center">Cross-referencing medical databases...</span>
                    <span className="h-6 flex items-center justify-center">Evaluating symptom patterns...</span>
                    <span className="h-6 flex items-center justify-center">Generating recommendations...</span>
                    <span className="h-6 flex items-center justify-center">Cross-referencing medical databases...</span>
                  </div>
                </div>
              </div>
            </div>
          ) : !analysisResult ? (
            /* STEP 1: INITIAL INPUT VIEW */
            <div className="space-y-6 relative z-10 animate-in fade-in duration-300">
              <div className="mb-12">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-widest text-primary">Symptom Analysis</span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 1 of 2</span>
                </div>
                <div className="flex gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-primary shadow-[0_0_10px_rgba(27,44,75,0.4)]"></div>
                  <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-800"></div>
                </div>
              </div>

              <div className="space-y-4 mb-10">
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight leading-tight">
                  What symptoms are <br /><span className="text-primary">you experiencing?</span>
                </h1>
                <p className="text-slate-500 dark:text-slate-400 text-base">
                  Describe how you feel in detail. Our Gemini AI will analyze your inputs to provide preliminary guidance.
                </p>
              </div>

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

              <div className="flex flex-wrap gap-2 py-2">
                {['Headache', 'Fever', 'Fatigue', 'Cough'].map(tag => (
                  <span
                    key={tag}
                    onClick={() => handleTagToggle(tag)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-all hover:scale-105 active:scale-95 ${selectedTags.includes(tag)
                        ? 'bg-primary text-white border-primary glow-button'
                        : 'bg-slate-100 dark:bg-primary/5 border-slate-200 dark:border-primary/10 text-slate-600 dark:text-slate-400 hover:border-primary/40'
                      }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="pt-6">
                <button
                  onClick={handleSymptomSubmit}
                  className="w-full group relative flex items-center justify-center h-12 bg-primary text-white font-bold text-sm rounded-xl overflow-hidden transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg shadow-primary/20"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Analyze Symptoms
                    <span className="material-symbols-outlined">auto_awesome</span>
                  </span>
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                </button>
                <p className="text-center mt-4 text-xs text-slate-500 flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-sm">lock</span>
                  Your health data is encrypted and private
                </p>
              </div>

              {/* Past Diagnoses Section */}
              {historyRecords.length > 0 && (
                <div className="mt-16 pt-8 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
                    <span className="material-symbols-outlined text-primary">history</span>
                    Recent Diagnoses
                  </h3>
                  <div className="space-y-4">
                    {historyRecords.map((record) => {
                      let diagnosisData = null;
                      try {
                         diagnosisData = typeof record.aiResult === 'string' ? JSON.parse(record.aiResult) : record.aiResult;
                      } catch {
                        diagnosisData = null;
                      }
                      
                      return (
                        <div key={record._id} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/50 flex flex-col sm:flex-row justify-between gap-4 group hover:border-primary/30 transition-all hover:shadow-md hover:scale-[1.01]">
                          <div className="flex-1">
                             <div className="flex items-center gap-3 mb-2">
                               <h4 className="font-bold text-slate-900 dark:text-white text-md">
                                 {diagnosisData?.predicted_disease || 'Pending Analysis'}
                               </h4>
                               <span className="text-xs text-slate-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                                 {new Date(record.createdAt).toLocaleDateString()}
                               </span>
                             </div>
                             <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                               "{record.symptoms}"
                             </p>
                             {diagnosisData?.recommended_specialist && (
                                <div className="mt-3 flex gap-2">
                                  <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[12px]">stethoscope</span>
                                    {diagnosisData.recommended_specialist}
                                  </span>
                                </div>
                             )}
                          </div>
                          {diagnosisData && (
                            <button 
                              onClick={() => {
                                setAnalysisResult(diagnosisData);
                                setRandomDoctors(generateDoctorRecommendations(diagnosisData.recommended_specialist));
                              }}
                              className="shrink-0 flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:text-primary hover:border-primary/50 transition-all self-start sm:self-center hover:shadow-sm"
                            >
                              View Insights
                              <span className="material-symbols-outlined text-lg">chevron_right</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STEP 2: RESULTS VIEW */
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 relative z-10">
              <div className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">auto_awesome</span>
                    AI Analysis Complete
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 2 of 2</span>
                </div>
                <div className="flex gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-primary shadow-[0_0_10px_rgba(27,44,75,0.4)]"></div>
                  <div className="h-1.5 flex-1 rounded-full bg-primary shadow-[0_0_10px_rgba(27,44,75,0.4)]"></div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/30 p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-primary/30">
                    <span className="material-symbols-outlined text-2xl">stethoscope</span>
                  </div>
                  <div>
                    <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-1">Predicted Condition</h2>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                      {analysisResult.predicted_disease}
                    </h3>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                      <span className="material-symbols-outlined text-lg text-slate-500">info</span>
                      Description
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[15px] whitespace-pre-wrap">
                      {analysisResult.description}
                    </p>
                  </div>

                  {ragSources.length > 0 && (
                    <div className="flex flex-wrap gap-2 items-center">
                      <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]">library_books</span>
                        Grounded in:
                      </span>
                      {ragSources.map((src, i) => (
                        <span key={i} className="text-[11px] font-semibold bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50 px-2 py-0.5 rounded-full">
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="bg-white/60 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-md">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-lg text-emerald-500">medication</span>
                      Recommended Medications
                    </h4>
                    {Array.isArray(analysisResult.recommended_medications) && analysisResult.recommended_medications.length > 0 ? (
                      <div className="space-y-3">
                        {analysisResult.recommended_medications.map((med, idx) => (
                          <div key={idx} className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="material-symbols-outlined text-emerald-500 text-[18px]">pill</span>
                              <span className="font-bold text-slate-900 dark:text-white">{med.name}</span>
                              {med.dosage && med.dosage !== 'As directed by physician' && (
                                <span className="ml-auto text-xs font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full">{med.dosage}</span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              {med.frequency && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">schedule</span>{med.frequency}</span>}
                              {med.duration && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">calendar_month</span>{med.duration}</span>}
                              {med.notes && <span className="col-span-2 flex items-center gap-1 text-amber-600 dark:text-amber-400"><span className="material-symbols-outlined text-[12px]">info</span>{med.notes}</span>}
                            </div>
                          </div>
                        ))}
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">warning</span>
                          Consult your physician before starting any medication.
                        </p>
                      </div>
                    ) : (
                      <p className="text-slate-600 dark:text-slate-300 font-medium">
                        {analysisResult.recommended_medication || 'Please consult a physician for medication advice.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">calendar_add_on</span>
                  Available Specialists
                </h3>
                <div className="space-y-3">
                  {randomDoctors.map((doc, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-primary/30 transition-all gap-4 group hover:scale-[1.01]">
                      <div className="flex items-center gap-4 w-full sm:w-auto">
                        <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-primary shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                          <span className="material-symbols-outlined">person</span>
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-[15px]">{doc.name}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{doc.speciality}</p>
                          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-100/50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-md inline-flex">
                            <span className="material-symbols-outlined text-[12px]">schedule</span>
                            Available: {doc.availableDays}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleOpenBookingModal(doc)}
                        className="w-full sm:w-auto px-6 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-xl transition-all shadow-md shadow-primary/20 shrink-0"
                      >
                        Book Appointment
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {followUp && (
                <div className="mt-8 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl p-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary">event_repeat</span>
                    Your Follow-Up Plan
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-shadow">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Follow-Up In</p>
                      <p className="text-lg font-bold text-primary">{followUp.followUpIn}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-shadow">
                      <p className="text-xs font-bold text-red-400 uppercase tracking-wider mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[13px]">emergency</span>Seek Emergency Care If</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{followUp.warningSign}</p>
                    </div>
                    {followUp.monitorSymptoms?.length > 0 && (
                      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-shadow">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Monitor These</p>
                        <ul className="space-y-1">{followUp.monitorSymptoms.map((s, i) => <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-1.5"><span className="material-symbols-outlined text-[13px] text-amber-500 mt-0.5">radio_button_checked</span>{s}</li>)}</ul>
                      </div>
                    )}
                    {followUp.lifestyleAdvice?.length > 0 && (
                      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-shadow">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Lifestyle Advice</p>
                        <ul className="space-y-1">{followUp.lifestyleAdvice.map((a, i) => <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-1.5"><span className="material-symbols-outlined text-[13px] text-emerald-500 mt-0.5">check_circle</span>{a}</li>)}</ul>
                      </div>
                    )}
                  </div>
                  {followUp.recurringPattern && (
                    <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 rounded-xl flex items-start gap-2">
                      <span className="material-symbols-outlined text-amber-500 text-[18px] shrink-0 mt-0.5">trending_up</span>
                      <p className="text-sm text-amber-700 dark:text-amber-300">{followUp.recurringPattern}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-8 text-center border-t border-slate-200 dark:border-slate-800 pt-6">
                <button
                  onClick={clearAnalysis}
                  className="text-sm font-bold text-slate-500 hover:text-primary transition-colors flex items-center justify-center gap-1 mx-auto"
                >
                  <span className="material-symbols-outlined text-lg">arrow_back</span>
                  Start New Analysis
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Critical Escalation Modal */}
      {showCriticalAlert && escalation && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-gradient-to-br from-red-600 to-red-800 p-6 text-white relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-32 h-32 bg-white/10 rounded-full" />
              <div className="relative z-10 flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-white text-3xl animate-pulse">emergency</span>
                </div>
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-red-200">{escalation.level} ALERT</span>
                  <h2 className="text-xl font-black text-white leading-tight">{escalation.condition}</h2>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-slate-700 dark:text-slate-300 text-[15px] leading-relaxed font-medium">{escalation.action}</p>
              <a
                href="tel:112"
                className="w-full flex items-center justify-center gap-3 py-4 bg-red-600 hover:bg-red-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-red-500/30 transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-2xl">call</span>
                Call 112 — Emergency Services
              </a>
              <button
                onClick={() => setShowCriticalAlert(false)}
                className="w-full py-3 border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                View AI Analysis Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal Overlay */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 duration-300 max-h-[95vh] md:max-h-[85vh]">
            
            <div className="hidden md:flex flex-col bg-slate-50 dark:bg-slate-800/50 w-1/3 p-8 border-r border-slate-200 dark:border-slate-700 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-bl-full pointer-events-none" />
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 relative z-10">Booking Details</h3>
              <img src={selectedDoctor.image} alt={selectedDoctor.name} className="w-24 h-24 bg-white dark:bg-slate-700 rounded-2xl mb-4 shadow-md border border-slate-200 dark:border-slate-600 relative z-10" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1 relative z-10">{selectedDoctor.name}</h2>
              <p className="text-primary font-bold text-sm mb-6 relative z-10">{selectedDoctor.speciality}</p>
              
              <div className="space-y-4 text-sm mt-auto relative z-10">
                <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-lg">school</span>
                  <span>{selectedDoctor.almaMater}</span>
                </div>
                <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-lg">local_hospital</span>
                  <span>{selectedDoctor.hospital}</span>
                </div>
                <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-lg">location_on</span>
                  <span>{selectedDoctor.location}</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col p-6 sm:p-8 overflow-y-auto">
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">event</span>
                  {isBookingSuccess ? 'Booking Confirmed' : 'Schedule Visit'}
                </h2>
                <button onClick={() => setSelectedDoctor(null)} className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-full transition-colors">
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>

              {isBookingSuccess ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-500 py-10">
                  <div className="w-24 h-24 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mb-6 border-4 border-white dark:border-slate-900 shadow-xl shadow-emerald-500/20">
                    <span className="material-symbols-outlined text-5xl text-emerald-500">check_circle</span>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">You're all set!</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-8 text-[15px] leading-relaxed">
                    Your appointment with <strong className="text-slate-700 dark:text-slate-300">{selectedDoctor.name}</strong> on <strong className="text-slate-700 dark:text-slate-300">{new Date(`${bookingForm.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</strong> at <strong className="text-slate-700 dark:text-slate-300">{bookingForm.time}</strong> has been confirmed.
                  </p>
                  <button 
                    onClick={() => setSelectedDoctor(null)} 
                    className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-3.5 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  {bookingErrorMessage && (
                    <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-xl text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-2">
                      <span className="material-symbols-outlined">error</span>
                      {bookingErrorMessage}
                    </div>
                  )}

                  <form onSubmit={handleBookSubmit} className="space-y-8">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs shadow-md shadow-primary/20">1</span>
                        Select a Date
                      </h3>
                      <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 md:p-5">
                        <div className="flex items-center justify-between mb-4 px-2">
                          <button type="button" onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1))} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"><span className="material-symbols-outlined text-slate-600 dark:text-slate-300">chevron_left</span></button>
                          <span className="font-bold text-slate-700 dark:text-slate-200">{selectedMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                          <button type="button" onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1))} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"><span className="material-symbols-outlined text-slate-600 dark:text-slate-300">chevron_right</span></button>
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-center mb-2">
                          {WEEKDAY_LABELS.map(l => <span key={l} className="text-[11px] font-bold text-slate-400">{l}</span>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {calendarDays.map(day => (
                            <button
                              key={day.iso}
                              type="button"
                              onClick={() => setBookingForm(p => ({...p, date: day.iso}))}
                              className={`h-9 text-sm rounded-lg flex items-center justify-center transition-all ${
                                bookingForm.date === day.iso 
                                  ? 'bg-primary text-white font-bold shadow-md shadow-primary/30 ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' 
                                  : day.inCurrentMonth ? 'text-slate-700 dark:text-slate-300 font-medium hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm border border-transparent hover:border-slate-200 dark:hover:border-slate-600' : 'text-slate-300 dark:text-slate-600'
                              }`}
                            >
                              {day.dayOfMonth}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="animate-in fade-in duration-500">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-md transition-colors ${bookingForm.date ? 'bg-primary text-white shadow-primary/20' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>2</span>
                        Select a Time
                      </h3>
                      <div className={`grid grid-cols-2 md:grid-cols-3 gap-3 transition-opacity ${!bookingForm.date ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                        {TIME_SLOTS.map(time => (
                          <button
                            key={time}
                            type="button"
                            onClick={() => setBookingForm(p => ({...p, time}))}
                            className={`py-3 rounded-xl text-sm font-bold transition-all border ${
                              bookingForm.time === time 
                                ? 'bg-primary border-primary text-white shadow-md shadow-primary/20 ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' 
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                            }`}
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={`animate-in fade-in duration-500 ${(!bookingForm.date || !bookingForm.time) ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-md transition-colors ${bookingForm.date && bookingForm.time ? 'bg-primary text-white shadow-primary/20' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>3</span>
                        Patient Details
                      </h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 ml-1">Patient Name</label>
                          <input 
                            type="text" 
                            required
                            className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                            value={bookingForm.patientName}
                            onChange={e => setBookingForm(p => ({...p, patientName: e.target.value}))}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 ml-1 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">edit_note</span>
                            Reason for Visit
                          </label>
                          <textarea 
                            required
                            className="w-full min-h-[120px] resize-none bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all text-[15px] leading-relaxed"
                            value={bookingForm.reason}
                            onChange={e => setBookingForm(p => ({...p, reason: e.target.value}))}
                          ></textarea>
                        </div>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={isBookingSubmitting || !bookingForm.date || !bookingForm.time || !bookingForm.reason || !bookingForm.patientName}
                      className="w-full bg-gradient-to-r from-primary to-[#2d436b] hover:from-primary hover:to-primary text-white font-bold py-4 rounded-xl shadow-xl shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none mt-4"
                    >
                      {isBookingSubmitting ? 'Confirming Appointment...' : 'Confirm Appointment'}
                      {!isBookingSubmitting && <span className="material-symbols-outlined">check_circle</span>}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
