import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, KeyRound, Lock, LogIn, User, UserCheck } from 'lucide-react';
import { authApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Primitives';

function normalizeContact(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return { kind: '', value: '', phone: null, email: '' };
  if (cleaned.includes('@')) {
    const lower = cleaned.toLowerCase();
    return { kind: 'email', value: lower, phone: null, email: lower };
  }
  const digits = cleaned.replace(/\D/g, '');
  const normalizedPhone =
    digits.length === 10
      ? `+91${digits}`
      : digits.startsWith('91') && digits.length === 12
        ? `+${digits}`
        : cleaned;
  const fallbackEmail = `mobile_${digits.slice(-10) || 'user'}@eventhive.local`;
  return { kind: 'phone', value: normalizedPhone, phone: normalizedPhone, email: fallbackEmail };
}

export function LoginPage() {
  useEffect(() => {
    document.title = 'Sign In · EventHive';
  }, []);

  const authCtx = useAuth();
  const navigate = useNavigate();

  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const completeAuth = (authData) => {
    const token = authData?.access_token || authData?.token || '';
    if (typeof authCtx?.saveSession === 'function') {
      authCtx.saveSession(authData);
    } else if (typeof authCtx?.login === 'function') {
      authCtx.login(token || authData, authData?.user);
    } else if (typeof authCtx?.setSession === 'function') {
      authCtx.setSession(authData);
    }
    toast.success('Signed in to EventHive.');
    navigate('/events', { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const rawId = userId.trim();
    if (!rawId || !password) {
      setErrorMsg('Enter your ID (email or mobile number) and password.');
      return;
    }

    setLoading(true);
    try {
      const parsed = normalizeContact(rawId);
      const payload =
        parsed.kind === 'email'
          ? { email: parsed.email, password }
          : { email: parsed.email, phone: parsed.phone, password };
      const authData = await authApi.login(payload);
      completeAuth(authData);
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid ID or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07090E] px-4 py-12 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E131F]/95 p-7 shadow-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Sign in to EventHive</h1>
          <p className="mt-1 text-sm text-slate-400">
            Enter your email or mobile number and password
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-red-500/35 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
              ID (Email or Mobile Number)
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-amber-400" />
              <input
                type="text"
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="rahul.nai0103@gmail.com or 9580586781"
                className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 pl-10 pr-3 font-mono text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-amber-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 pl-10 pr-10 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-amber-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            Sign In
          </Button>
        </form>

        <div className="border-t border-white/10 pt-4 text-center text-xs text-slate-400">
          Need an account?{' '}
          <Link to="/register" className="inline-flex items-center gap-1 font-bold text-amber-400 hover:underline">
            <UserCheck className="h-3.5 w-3.5" /> Register with OTP
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  useEffect(() => {
    document.title = 'Create Account · EventHive';
  }, []);

  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSendRegisterOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const parsed = normalizeContact(contact);
    if (!name.trim() || !parsed.value || password.length < 8) {
      setErrorMsg('Enter your name, mobile/email, and a password of at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await authApi.sendOtp(parsed.value);
      setOtpSent(true);
      toast.success('OTP generated. Check your backend PowerShell window.');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not send registration OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanOtp = String(otpCode || '').trim();
    if (!cleanOtp) {
      setErrorMsg('Enter the 6-digit OTP printed in PowerShell.');
      return;
    }

    const parsed = normalizeContact(contact);
    setLoading(true);
    try {
      await authApi.verifyOtp({
        phone: parsed.value,
        otp: cleanOtp,
        code: cleanOtp,
        name: name.trim(),
      });

      await authApi.register({
        name: name.trim(),
        email: parsed.email,
        phone: parsed.phone,
        password,
      });

      toast.success('Registration verified. Please sign in with your ID and password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || 'Registration or OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07090E] px-4 py-12 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E131F]/95 p-7 shadow-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Create an account</h1>
          <p className="mt-1 text-sm text-slate-400">
            Enter your details, verify the OTP from PowerShell, then sign in on Login
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-red-500/35 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendRegisterOtp} className="space-y-4">
            <div>
              <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                Username / Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Abhishek Kanojia"
                className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                Mobile Number or Email
              </label>
              <input
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="9580586781 or rahul.nai0103@gmail.com"
                className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 font-mono text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                Password (8+ characters)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password (8+ chars)"
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 pl-3 pr-10 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-amber-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Send OTP &amp; Continue
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndRegister} className="space-y-4">
            <div>
              <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                Enter 6-Digit OTP From PowerShell
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-amber-400" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-amber-400/60 bg-[#090C14] py-2.5 pl-10 pr-3 font-mono text-sm tracking-widest text-white"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Verify OTP &amp; Go to Login
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => { setOtpSent(false); setOtpCode(''); setErrorMsg(''); }}
                className="text-xs text-slate-400 hover:text-amber-300"
              >
                Change details or resend OTP
              </button>
            </div>
          </form>
        )}

        <div className="border-t border-white/10 pt-4 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="inline-flex items-center gap-1 font-bold text-amber-400 hover:underline">
            <LogIn className="h-3.5 w-3.5" /> Sign in with ID &amp; Password
          </Link>
        </div>
      </div>
    </div>
  );
}