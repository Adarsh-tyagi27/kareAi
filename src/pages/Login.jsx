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
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(27,44,75,0.16),_transparent_30%),linear-gradient(135deg,_#eef3f8_0%,_#f8fbff_52%,_#e6edf5_100%)] px-6 py-10 text-slate-900">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl overflow-hidden rounded-[32px] border border-white/60 bg-white/75 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-primary px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[linear-gradient(150deg,rgba(255,255,255,0.18),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.22),transparent_25%)]" />
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold tracking-wide">
              <span className="material-symbols-outlined">health_and_safety</span>
              CareAI Access Portal
            </div>
            <div className="space-y-4">
              <h1 className="max-w-md text-5xl font-black leading-tight tracking-tight">
                Secure health access built for daily care.
              </h1>
              <p className="max-w-md text-base text-white/80">
                Sign in to review appointments, symptom analysis, lab updates, and your personal care profile from one place.
              </p>
            </div>
          </div>
          <div className="relative z-10 grid gap-4 sm:grid-cols-3">
            {[
              ['24/7', 'Care timeline'],
              ['1 Tap', 'Profile sync']
            ].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <p className="text-2xl font-black">{value}</p>
                <p className="mt-1 text-sm text-white/75">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-md space-y-8">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.28em] text-primary/70">Welcome Back</p>
              <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-900">Log in</h2>
              <p className="mt-2 text-sm text-slate-500">
                Use the account you created for CareAI to continue.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Email</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:bg-white"
                  type="email"
                  value={formData.email}
                  onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Password</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:bg-white"
                  type="password"
                  value={formData.password}
                  onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
                  placeholder="Enter your password"
                  required
                />
              </div>

              {errorMessage ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {errorMessage}
                </div>
              ) : null}

              <button
                className="w-full rounded-2xl bg-primary px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary/95 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="text-sm text-slate-500">
              Need an account?{' '}
              <Link className="font-bold text-primary hover:underline" to="/signup">
                Create one
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}