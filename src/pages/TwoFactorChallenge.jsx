import { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function TwoFactorChallenge() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setCurrentUser } = useAuth();
  
  const challengeId = location.state?.challengeId;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const inputs = useRef([]);

  if (!challengeId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="text-rose-500 mb-4">Invalid login session.</p>
          <button onClick={() => navigate('/login')} className="text-primary hover:underline font-bold">
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (element, index) => {
    // If the input is not a number and we're not dealing with recovery codes (which are hex)
    // Wait, recovery codes can contain letters. Let's just allow alphanumeric.
    if (!/^[a-zA-Z0-9]*$/.test(element.value)) return false;
    
    const newOtp = [...otp];
    newOtp[index] = element.value.toLowerCase();
    setOtp(newOtp);

    if (element.value !== '' && index < 5) {
      inputs.current[index + 1].focus();
    }
    setErrorMessage('');
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && otp[index] === '' && index > 0) {
      inputs.current[index - 1].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = otp.join('');
    
    if (token.length !== 6 && token.length !== 8) { // 6 for TOTP, 8 for recovery
      setErrorMessage('Please enter a valid 6-digit code or 8-character recovery code.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const apiBase = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${apiBase}/api/auth/2fa/verify-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, token })
      });
      const data = await res.json();
      
      if (res.ok) {
        // We bypass the normal AuthContext login and manually set the user since we just got the cookie
        setCurrentUser(data.user);
        localStorage.setItem('careai_user', JSON.stringify(data.user)); // Temporary compat
        navigate('/');
      } else {
        setErrorMessage(data.error || 'Invalid code.');
        setIsSubmitting(false);
      }
    } catch (err) {
      setErrorMessage('Unable to connect to the server.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_right,_rgba(27,44,75,0.12),_transparent_32%),linear-gradient(135deg,_#f7fafc_0%,_#edf4fa_48%,_#e3ecf5_100%)] px-6 py-10">
      <div className="w-full max-w-md rounded-[32px] bg-white/80 p-8 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl border border-white/70">
        <div className="text-center mb-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
            <span className="material-symbols-outlined text-3xl">phonelink_lock</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">Two-Factor Auth</h2>
          <p className="mt-2 text-sm text-slate-500">
            Enter the 6-digit code from your authenticator app.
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
                className="w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-bold rounded-2xl border border-slate-200 bg-slate-50 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 uppercase"
              />
            ))}
          </div>
          
          <div className="text-center">
            <button 
              type="button" 
              className="text-xs text-slate-400 hover:text-primary transition-colors"
              onClick={() => {
                if (otp.length === 6) setOtp(Array(8).fill(''));
                else setOtp(Array(6).fill(''));
                setErrorMessage('');
              }}
            >
              {otp.length === 6 ? 'Use an 8-character recovery code instead' : 'Use a 6-digit authenticator code instead'}
            </button>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
              <span className="material-symbols-outlined text-[18px] text-rose-500 mt-0.5 shrink-0">error</span>
              <p className="text-sm text-rose-700 leading-relaxed">{errorMessage}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-primary px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary/95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Verifying...' : 'Verify'}
          </button>
        </form>
      </div>
    </div>
  );
}
