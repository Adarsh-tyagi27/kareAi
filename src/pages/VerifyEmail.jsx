import { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const email = searchParams.get('email');

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState('');
  const inputs = useRef([]);

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Redirect back to signup if no email is present
  if (!email) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-10">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl border border-slate-100 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-4">
            <span className="material-symbols-outlined text-3xl">error</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Invalid Session</h2>
          <p className="text-slate-500 mb-6">No email address was found to verify.</p>
          <button onClick={() => navigate('/signup')} className="w-full rounded-2xl bg-slate-100 px-4 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-200">
            Return to Signup
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (element, index) => {
    if (isNaN(element.value)) return false;
    
    const newOtp = [...otp];
    newOtp[index] = element.value;
    setOtp(newOtp);

    // Focus next input
    if (element.value !== '' && index < 5) {
      inputs.current[index + 1].focus();
    }
    setErrorMessage('');
  };

  const handleKeyDown = (e, index) => {
    // Handle backspace
    if (e.key === 'Backspace' && otp[index] === '' && index > 0) {
      inputs.current[index - 1].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = otp.join('');
    
    if (token.length !== 6) {
      setErrorMessage('Please enter the full 6-digit code.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const apiBase = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${apiBase}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token })
      });
      const data = await res.json();
      
      if (res.ok) {
        setSuccess(true);
      } else {
        setErrorMessage(data.error || 'Failed to verify email.');
        setIsSubmitting(false);
      }
    } catch (err) {
      setErrorMessage('Unable to connect to the server. Please try again later.');
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    
    setResendMessage('');
    setErrorMessage('');
    
    try {
      const apiBase = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${apiBase}/api/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      const data = await res.json();
      if (res.ok) {
        setResendCooldown(60);
        setResendMessage(data.message || 'Verification code sent.');
      } else {
        setErrorMessage(data.error || 'Failed to resend code.');
      }
    } catch (err) {
      setErrorMessage('Unable to connect to the server.');
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-10">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl border border-slate-100 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4">
            <span className="material-symbols-outlined text-3xl">check_circle</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Email Verified!</h2>
          <p className="text-slate-500 mb-6">Your account has been successfully verified.</p>
          <button onClick={() => navigate('/login')} className="w-full rounded-2xl bg-primary px-4 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-primary/90">
            Continue to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_right,_rgba(27,44,75,0.12),_transparent_32%),linear-gradient(135deg,_#f7fafc_0%,_#edf4fa_48%,_#e3ecf5_100%)] px-6 py-10">
      <div className="w-full max-w-md rounded-[32px] bg-white/80 p-8 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl border border-white/70">
        <div className="text-center mb-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
            <span className="material-symbols-outlined text-3xl">mark_email_unread</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">Check your inbox</h2>
          <p className="mt-2 text-sm text-slate-500">
            We've sent a 6-digit verification code to<br />
            <span className="font-bold text-slate-700">{email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-between gap-2 sm:gap-3">
            {otp.map((digit, index) => (
              <input
                key={index}
                type="text"
                maxLength="1"
                value={digit}
                ref={(el) => (inputs.current[index] = el)}
                onChange={(e) => handleChange(e.target, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className="w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-bold rounded-2xl border border-slate-200 bg-slate-50 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            ))}
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
              <span className="material-symbols-outlined text-[18px] text-rose-500 mt-0.5 shrink-0">error</span>
              <p className="text-sm text-rose-700 leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {resendMessage && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <span className="material-symbols-outlined text-[18px] text-emerald-600 mt-0.5 shrink-0">info</span>
              <p className="text-sm text-emerald-800 leading-relaxed">{resendMessage}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-primary px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary/95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-slate-500">
          Didn't receive the email?{' '}
          <button 
            type="button"
            className={`font-bold transition-colors ${resendCooldown > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-primary hover:underline'}`}
            disabled={resendCooldown > 0}
            onClick={handleResend}
          >
            {resendCooldown > 0 ? `Wait ${resendCooldown}s to resend` : 'Click to resend'}
          </button>
        </p>
      </div>
    </div>
  );
}
