import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function SecuritySettings() {
  const { currentUser } = useAuth();
  
  const [setupData, setSetupData] = useState(null); // { secret, qrCodeUrl }
  const [verifyToken, setVerifyToken] = useState('');
  const [password, setPassword] = useState('');
  const [disableToken, setDisableToken] = useState('');
  
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(currentUser?.twoFactorEnabled === 1);


  const handleStartSetup = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      const apiBase = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${apiBase}/api/auth/2fa/setup/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      
      if (res.ok) {
        setSetupData(data);
      } else {
        setError(data.error || 'Failed to start 2FA setup.');
      }
    } catch (err) {
      setError('Unable to connect to the server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySetup = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const apiBase = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${apiBase}/api/auth/2fa/setup/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: setupData.secret, token: verifyToken })
      });
      const data = await res.json();
      
      if (res.ok) {
        setTwoFactorEnabled(true);
        setRecoveryCodes(data.recoveryCodes);
        setSuccessMessage('Two-Factor Authentication has been successfully enabled.');
        setSetupData(null);
      } else {
        setError(data.error || 'Invalid verification code.');
      }
    } catch (err) {
      setError('Unable to connect to the server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const apiBase = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${apiBase}/api/auth/2fa/disable`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, token: disableToken })
      });
      const data = await res.json();
      
      if (res.ok) {
        setTwoFactorEnabled(false);
        setSuccessMessage('Two-Factor Authentication has been disabled.');
        setPassword('');
        setDisableToken('');
      } else {
        setError(data.error || 'Failed to disable 2FA. Please check your password and code.');
      }
    } catch (err) {
      setError('Unable to connect to the server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Security Settings</h1>
        <p className="mt-2 text-lg text-slate-500 font-medium">Manage your account security and authentication methods.</p>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
          <span className="material-symbols-outlined text-[18px] text-rose-500 mt-0.5 shrink-0">error</span>
          <p className="text-sm text-rose-700 leading-relaxed">{error}</p>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <span className="material-symbols-outlined text-[18px] text-emerald-600 mt-0.5 shrink-0">check_circle</span>
          <p className="text-sm text-emerald-800 leading-relaxed">{successMessage}</p>
        </div>
      )}

      {/* 2FA Section */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-sm border border-slate-200 mb-8">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary">phonelink_lock</span>
            <h3 className="text-lg font-bold text-slate-900">Two-Factor Authentication (2FA)</h3>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${twoFactorEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
            {twoFactorEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
        
        <div className="p-6">
          {!twoFactorEnabled && !setupData && (
            <div className="text-center py-6">
              <p className="text-slate-600 mb-6 max-w-md mx-auto">
                Add an extra layer of security to your account. Once enabled, you'll be prompted to enter a 6-digit code from your authenticator app when logging in.
              </p>
              <button
                onClick={handleStartSetup}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary/90"
              >
                <span className="material-symbols-outlined text-lg">add_moderator</span>
                Set up 2FA
              </button>
            </div>
          )}

          {setupData && !twoFactorEnabled && (
            <div className="max-w-xl mx-auto">
              <ol className="list-decimal list-inside space-y-6 text-slate-700">
                <li className="font-medium">
                  Scan this QR code with your authenticator app (like Google Authenticator or Authy):
                  {setupData?.qrCodeUrl && (
                    <div className="mt-4 mb-2 flex justify-center p-4 bg-white rounded-2xl border border-slate-200">
                      <img src={setupData.qrCodeUrl} alt="2FA QR Code" className="w-48 h-48" />
                    </div>
                  )}
                  <p className="text-xs text-slate-500 text-center">
                    Or enter this code manually: <strong className="font-mono bg-slate-100 px-2 py-1 rounded">{setupData.secret}</strong>
                  </p>
                </li>
                <li className="font-medium">
                  Enter the 6-digit code generated by the app to verify:
                  <form onSubmit={handleVerifySetup} className="mt-4 flex gap-3">
                    <input
                      type="text"
                      placeholder="000000"
                      maxLength="6"
                      value={verifyToken}
                      onChange={(e) => setVerifyToken(e.target.value)}
                      className="block w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      required
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting || verifyToken.length !== 6}
                      className="whitespace-nowrap rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
                    >
                      Verify & Enable
                    </button>
                  </form>
                </li>
              </ol>
            </div>
          )}

          {twoFactorEnabled && (
            <div className="max-w-xl mx-auto">
              <p className="text-slate-600 mb-6">
                Two-Factor Authentication is currently enabled. You will need your authenticator app to log in.
              </p>
              
              <form onSubmit={handleDisable2FA} className="bg-rose-50 border border-rose-100 rounded-2xl p-6">
                <h4 className="font-bold text-rose-800 mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">warning</span>
                  Disable 2FA
                </h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-rose-800 mb-1">Current Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm focus:border-rose-400 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-rose-800 mb-1">Authenticator Code</label>
                    <input
                      type="text"
                      placeholder="000000"
                      maxLength="6"
                      value={disableToken}
                      onChange={(e) => setDisableToken(e.target.value)}
                      className="block w-full rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm focus:border-rose-400 focus:outline-none"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || !password || disableToken.length !== 6}
                    className="w-full rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
                  >
                    Disable Two-Factor Authentication
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Recovery Codes Modal (Shown only once after setup) */}
      {recoveryCodes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-black text-slate-900">Recovery Codes</h2>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <span className="material-symbols-outlined">key</span>
              </span>
            </div>
            
            <div className="mb-6 rounded-2xl bg-amber-50 p-4 border border-amber-200">
              <p className="text-sm font-bold text-amber-800 mb-2">Save these codes in a safe place!</p>
              <p className="text-xs text-amber-700">
                If you lose access to your authenticator app, you can use these codes to log in. Each code can only be used once. <strong>They will not be shown again.</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-8">
              {recoveryCodes.map((code, i) => (
                <div key={i} className="font-mono text-center font-bold tracking-wider text-slate-700 bg-slate-100 border border-slate-200 rounded-lg py-2">
                  {code}
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                navigator.clipboard.writeText(recoveryCodes.join('\n'));
                setRecoveryCodes(null);
              }}
              className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              I have saved these codes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
