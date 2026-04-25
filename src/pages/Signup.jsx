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
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(27,44,75,0.12),_transparent_32%),linear-gradient(135deg,_#f7fafc_0%,_#edf4fa_48%,_#e3ecf5_100%)] px-6 py-10 text-slate-900">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl overflow-hidden rounded-[32px] border border-white/70 bg-white/80 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:grid-cols-[0.95fr_1.05fr]">
        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-md space-y-8">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.28em] text-primary/70">Get Started</p>
              <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-900">Create your account</h2>
              <p className="mt-2 text-sm text-slate-500">
                Set up your CareAI login and we will use those details across your profile.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Full name</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:bg-white"
                  type="text"
                  value={formData.name}
                  onChange={handleChange('name')}
                  placeholder="Alex Johnson"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Email</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:bg-white"
                  type="email"
                  value={formData.email}
                  onChange={handleChange('email')}
                  placeholder="alex@example.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Password</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:bg-white"
                  type="password"
                  value={formData.password}
                  onChange={handleChange('password')}
                  placeholder="Create a strong password"
                  required
                />
                {/* Live password strength checklist */}
                {passwordStrengthItems && (
                  <ul className="mt-2 space-y-1">
                    {passwordStrengthItems.map((rule) => (
                      <li key={rule.label} className={`flex items-center gap-2 text-xs font-medium transition-colors ${rule.passed ? 'text-emerald-600' : 'text-slate-400'}`}>
                        <span className="material-symbols-outlined text-[14px]">
                          {rule.passed ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                        {rule.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Confirm password</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:bg-white"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  placeholder="Repeat your password"
                  required
                />
              </div>

              {errorMessage ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
                  <span className="material-symbols-outlined text-[18px] text-rose-500 mt-0.5 shrink-0">error</span>
                  <p className="text-sm text-rose-700 leading-relaxed">{errorMessage}</p>
                </div>
              ) : null}

              <button
                className="w-full rounded-2xl bg-primary px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary/95 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? 'Creating account…' : 'Create Account'}
              </button>
            </form>

            <p className="text-sm text-slate-500">
              Already registered?{' '}
              <Link className="font-bold text-primary hover:underline" to="/login">
                Log in
              </Link>
            </p>
          </div>
        </section>

        <section className="relative hidden overflow-hidden bg-slate-950 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(27,44,75,0.9),rgba(15,23,42,0.95)),radial-gradient(circle_at_top_right,rgba(129,140,248,0.18),transparent_25%)]" />
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold tracking-wide">
              <span className="material-symbols-outlined">shield_lock</span>
              Personalize Your CareAI Profile
            </div>
            <div className="space-y-4">
              <h1 className="max-w-md text-5xl font-black leading-tight tracking-tight">
                One account, every care touchpoint.
              </h1>
              <p className="max-w-md text-base text-white/80">
                Your name, email, patient ID, and member details automatically appear in the profile area after sign-up.
              </p>
            </div>
          </div>
          <div className="relative z-10 space-y-4 rounded-[28px] border border-white/10 bg-white/10 p-6 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-white/60">Included</p>
                <p className="mt-2 text-2xl font-black">Profile Sync</p>
              </div>
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-200">
                Enabled
              </span>
            </div>
            <div className="grid gap-3 text-sm text-white/80">
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-3">Editable account name and contact details</div>
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-3">Protected access to dashboard, labs, and appointments</div>
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-3">Persistent login stored securely in this browser</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}