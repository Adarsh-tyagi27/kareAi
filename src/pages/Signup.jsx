import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Password rules — must match server-side Zod schema in server.js
const PASSWORD_RULES = [
  { test: (p) => p.length >= 8,            label: 'At least 8 characters' },
  { test: (p) => /[A-Z]/.test(p),          label: 'One uppercase letter (A–Z)' },
  { test: (p) => /[0-9]/.test(p),          label: 'One number (0–9)' },
  { test: (p) => /[^a-zA-Z0-9]/.test(p),  label: 'One special character (!@#$ …)' },
];

const validatePassword = (password) => {
  const failed = PASSWORD_RULES.find((rule) => !rule.test(password));
  if (failed) return `Password needs: ${failed.label}.`;
  return null;
};

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    setFormData((current) => ({ ...current, [field]: event.target.value }));
    setErrorMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    // ── Client-side checks (instant, no server round-trip needed) ────────────
    if (!formData.name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter them.');
      return;
    }

    // ── Server request ────────────────────────────────────────────────────────
    setIsSubmitting(true);

    try {
      const result = await signup({
        name: formData.name,
        email: formData.email,
        password: formData.password
      });

      if (!result?.ok) {
        setErrorMessage(
          typeof result?.error === 'string'
            ? result.error
            : 'Something went wrong. Please try again.'
        );
        return;
      }

      if (result?.requiresVerification) {
        navigate(`/verify-email?email=${encodeURIComponent(formData.email)}`);
        return;
      }

      navigate('/profile');
    } catch {
      setErrorMessage('Unable to connect to the server. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show live strength hints while the user is typing their password
  const passwordStrengthItems = formData.password
    ? PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(formData.password) }))
    : null;

  return (
    <div className="min-h-screen px-6 py-10 flex items-center justify-center relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_rgba(20,184,166,0.03),_transparent_80%)] pointer-events-none" />
      
      {/* Centered Floating Card */}
      <div className="mx-auto w-full max-w-5xl grid min-h-[650px] overflow-hidden rounded-[40px] bg-white dark:bg-slate-900 shadow-2xl border border-slate-100 dark:border-slate-800 lg:grid-cols-[1.1fr_0.9fr] relative z-10">
        
        {/* Left side - Branding & Visuals */}
        <section className="hidden lg:flex flex-col relative items-start justify-center p-14 bg-slate-50/50 dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,_rgba(20,184,166,0.04),_transparent_50%)]" />
          
          <div className="relative z-10 w-full max-w-sm">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 text-accent flex items-center justify-center border border-slate-100 dark:border-slate-700 shadow-sm mb-12">
              <span className="material-symbols-outlined !text-3xl">shield_lock</span>
            </div>
            <h2 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1] mb-6">
              Secure clinical <br/>
              <span className="text-accent">onboarding.</span>
            </h2>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed mb-12">
              Join thousands of medical professionals using CareAI to streamline diagnostics and improve patient outcomes through data intelligence.
            </p>
            
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="mt-1 w-5 h-5 rounded-full bg-white dark:bg-slate-800 text-accent flex items-center justify-center flex-shrink-0 shadow-sm border border-slate-100 dark:border-slate-700">
                  <span className="material-symbols-outlined !text-[12px] font-black">check</span>
                </div>
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">End-to-End Encryption</div>
                  <div className="text-xs text-slate-500 mt-1">All patient data is encrypted at rest and in transit.</div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="mt-1 w-5 h-5 rounded-full bg-white dark:bg-slate-800 text-accent flex items-center justify-center flex-shrink-0 shadow-sm border border-slate-100 dark:border-slate-700">
                  <span className="material-symbols-outlined !text-[12px] font-black">check</span>
                </div>
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Professional Verification</div>
                  <div className="text-xs text-slate-500 mt-1">We verify all clinical credentials before granting access.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right side - Signup Form */}
        <section className="flex items-center justify-center p-8 sm:p-12 lg:p-14 bg-white dark:bg-slate-900 overflow-y-auto">
          <div className="w-full max-w-sm py-8 lg:py-0">
            <div className="text-center lg:text-left space-y-3 mb-10">
              <div className="lg:hidden mx-auto w-12 h-12 rounded-xl bg-accent/10 text-accent flex items-center justify-center border border-accent/20 mb-6">
                <span className="material-symbols-outlined !text-2xl">shield_lock</span>
              </div>
              <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Create Profile</h1>
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Provide your details to request clinical access.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Full Name</label>
                <input
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 px-5 py-3.5 text-sm font-bold outline-none transition focus:border-accent focus:bg-white dark:focus:bg-slate-950 shadow-sm"
                  type="text"
                  value={formData.name}
                  onChange={handleChange('name')}
                  placeholder="Dr. Alex Johnson"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Access Email</label>
                <input
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 px-5 py-3.5 text-sm font-bold outline-none transition focus:border-accent focus:bg-white dark:focus:bg-slate-950 shadow-sm"
                  type="email"
                  value={formData.email}
                  onChange={handleChange('email')}
                  placeholder="alex@clinical.edu"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Security Key</label>
                <input
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 px-5 py-3.5 text-sm font-bold outline-none transition focus:border-accent focus:bg-white dark:focus:bg-slate-950 shadow-sm"
                  type="password"
                  value={formData.password}
                  onChange={handleChange('password')}
                  placeholder="••••••••"
                  required
                />
                {passwordStrengthItems && (
                  <ul className="mt-3 grid grid-cols-2 gap-2 ml-1">
                    {passwordStrengthItems.map((rule) => (
                      <li key={rule.label} className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-tight transition-colors ${rule.passed ? 'text-teal-500' : 'text-slate-300'}`}>
                        <span className="material-symbols-outlined !text-[12px]">
                          {rule.passed ? 'task_alt' : 'circle'}
                        </span>
                        {rule.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Confirm Key</label>
                <input
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 px-5 py-3.5 text-sm font-bold outline-none transition focus:border-accent focus:bg-white dark:focus:bg-slate-950 shadow-sm"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  placeholder="••••••••"
                  required
                />
              </div>

              {errorMessage && (
                <div className="rounded-2xl border border-rose-100 bg-rose-50/50 px-5 py-4 text-[10px] font-black text-rose-500 uppercase tracking-widest animate-in fade-in text-center">
                  {errorMessage}
                </div>
              )}

              <div className="pt-2">
                <button
                  className="w-full rounded-2xl bg-accent px-6 py-4 text-xs font-black text-white shadow-lg shadow-accent/20 transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 uppercase tracking-widest"
                  disabled={isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? 'Provisioning...' : 'Request Access'}
                </button>
              </div>
            </form>

            <p className="mt-8 text-center lg:text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              Already verified?{' '}
              <Link className="text-accent hover:underline font-bold" to="/login">
                Access Vault
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}