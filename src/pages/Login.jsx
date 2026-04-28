import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const result = await login(formData);

      if (!result?.ok) {
        setErrorMessage(
          typeof result?.error === 'string'
            ? result.error
            : 'Something went wrong. Please try again.'
        );
        return;
      }

      if (result.requiresTwoFactor) {
        navigate('/2fa-challenge', { state: { challengeId: result.challengeId } });
        return;
      }

      navigate('/');
    } catch {
      setErrorMessage('Unable to connect to the server. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen px-6 py-10 flex items-center justify-center relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_rgba(14,165,233,0.03),_transparent_80%)] pointer-events-none" />
      
      {/* Centered Floating Card */}
      <div className="mx-auto w-full max-w-5xl grid min-h-[600px] overflow-hidden rounded-[40px] bg-white dark:bg-slate-900 shadow-2xl border border-slate-100 dark:border-slate-800 lg:grid-cols-[1.1fr_0.9fr] relative z-10">
        
        {/* Left side - Branding & Visuals */}
        <section className="hidden lg:flex flex-col relative items-start justify-center p-14 bg-slate-50/50 dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,_rgba(14,165,233,0.04),_transparent_50%)]" />
          
          <div className="relative z-10 w-full max-w-sm">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 text-primary flex items-center justify-center border border-slate-100 dark:border-slate-700 shadow-sm mb-12">
              <span className="material-symbols-outlined !text-3xl">health_and_safety</span>
            </div>
            <h2 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1] mb-6">
              Intelligent healthcare <br/>
              <span className="text-primary">reimagined.</span>
            </h2>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed mb-12">
              CareAI leverages advanced diagnostic models to assist clinical professionals in providing precise, data-driven patient care.
            </p>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1">
                <div className="text-xl font-black text-slate-900 dark:text-white">99.9%</div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Uptime SLA</div>
              </div>
              <div className="space-y-1">
                <div className="text-xl font-black text-slate-900 dark:text-white">HIPAA</div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Compliant Infrastructure</div>
              </div>
            </div>
          </div>
        </section>

        {/* Right side - Login Form */}
        <section className="flex items-center justify-center p-8 sm:p-12 lg:p-14 bg-white dark:bg-slate-900">
          <div className="w-full max-w-sm">
            <div className="text-center lg:text-left space-y-3 mb-10">
              <div className="lg:hidden mx-auto w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 mb-6">
                <span className="material-symbols-outlined !text-2xl">health_and_safety</span>
              </div>
              <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Welcome back</h1>
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Sign in to your clinical workspace to continue.
              </p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Access Email</label>
                <input
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 px-5 py-4 text-sm font-bold outline-none transition focus:border-primary focus:bg-white dark:focus:bg-slate-950 shadow-sm"
                  type="email"
                  value={formData.email}
                  onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
                  placeholder="name@clinical.edu"
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Secure Key</label>
                  <button type="button" className="text-[10px] font-black uppercase tracking-[0.1em] text-primary hover:underline">Forgot Key?</button>
                </div>
                <input
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 px-5 py-4 text-sm font-bold outline-none transition focus:border-primary focus:bg-white dark:focus:bg-slate-950 shadow-sm"
                  type="password"
                  value={formData.password}
                  onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
                  placeholder="••••••••"
                  required
                />
              </div>

              {errorMessage && (
                <div className="rounded-2xl border border-rose-100 bg-rose-50/50 px-5 py-4 text-[10px] font-black text-rose-500 uppercase tracking-widest animate-in fade-in text-center">
                  {errorMessage}
                </div>
              )}

              <div className="pt-2 space-y-4">
                <button
                  className="w-full rounded-2xl bg-primary px-6 py-4 text-xs font-black text-white shadow-lg shadow-primary/20 transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 uppercase tracking-widest"
                  disabled={isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? 'Verifying...' : 'Authenticate'}
                </button>

                <button
                  className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm"
                  type="button"
                  onClick={() => setFormData({ email: 'test@example.com', password: 'Password123!' })}
                >
                  Autofill Sandbox
                </button>
              </div>
            </form>

            <p className="mt-8 text-center lg:text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              New to the platform?{' '}
              <Link className="text-primary hover:underline font-bold" to="/signup">
                Request Profile
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}