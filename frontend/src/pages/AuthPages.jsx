import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, KeyRound, Lock, Mail, Phone, ShieldCheck, Smartphone, Ticket, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi, eventsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Button, ImageCollage } from '../components/ui/Primitives';

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#07090E] text-slate-100">
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-white/[0.08] bg-spatial-grid relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-amber-500/15 blur-[120px]" />
        <div className="flex items-center gap-2.5 text-2xl font-extrabold text-white relative z-10">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950">
            <Ticket className="h-5 w-5" />
          </span>
          <span>Event<span className="text-amber-400">Hive</span></span>
        </div>
        <div className="my-auto max-w-lg space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 font-mono text-xs font-bold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" /> OTP + JWT + RAZORPAY VERIFIED
          </div>
          <h1 className="text-4xl font-extrabold leading-tight text-white">
            Instant mobile OTP login & <span className="text-amber-400">zero-oversale</span> box office.
          </h1>
          <p className="text-slate-400">Sign in via mobile OTP or email credentials, pay via Razorpay UPI QR, and receive scannable digital passes.</p>
          <ImageCollage />
        </div>
        <p className="font-mono text-xs text-slate-500 relative z-10">© 2026 EVENTHIVE TICKETING ENGINE</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E131F] p-8 shadow-2xl">
          <h2 className="text-2xl font-extrabold text-white">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  useEffect(() => { document.title = 'Sign in · EventHive'; }, []);
  const [mode, setMode] = useState('otp'); // 'otp' | 'email'
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const completeLogin = (data) => {
    saveSession(data);
    queryClient.prefetchQuery({ queryKey: ['events', 'list', { page: 1, page_size: 12 }], queryFn: () => eventsApi.list({ page: 1, page_size: 12 }) });
    navigate(data.user.role === 'admin' ? '/admin' : '/', { replace: true });
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      const res = await authApi.sendOtp(phone);
      setOtpSent(true);
      if (res.dev_otp) {
        setDevOtpHint(res.dev_otp);
        toast.success(`OTP sent to ${res.phone} (Demo SMS: ${res.dev_otp})`);
      } else {
        toast.success(`6-digit OTP sent via SMS to ${res.phone}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      const data = await authApi.verifyOtp({ phone, otp });
      toast.success('Mobile number verified!');
      completeLogin(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      const data = await authApi.login({ email, password });
      completeLogin(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell title="Sign in to EventHive" subtitle="Verify via Mobile OTP or sign in with your email">
      {/* Dual Auth Mode Switcher */}
      <div className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#07090E] p-1">
        <button
          type="button"
          onClick={() => { setMode('otp'); setError(''); }}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
            mode === 'otp' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" /> Mobile OTP
        </button>
        <button
          type="button"
          onClick={() => { setMode('email'); setError(''); }}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
            mode === 'email' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Mail className="h-3.5 w-3.5" /> Email & Password
        </button>
      </div>

      {error && <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}

      {mode === 'otp' ? (
        !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label htmlFor="otp-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Mobile Number (+91)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
                <input
                  id="otp-phone"
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 font-mono text-white placeholder:text-slate-500 focus:border-amber-400"
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">We will send a 6-digit verification OTP to your mobile number first.</p>
            </div>
            <Button type="submit" variant="primary" loading={pending} className="w-full">
              {pending ? 'Sending OTP…' : 'Send OTP to Mobile'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {devOtpHint && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 font-mono text-xs text-amber-300">
                SMS OTP Dispatched: <strong>{devOtpHint}</strong>
              </div>
            )}
            <div>
              <label htmlFor="otp-code" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Enter 6-Digit OTP sent to {phone}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 font-mono text-lg tracking-[0.4em] text-amber-400 focus:border-amber-400"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" loading={pending} disabled={otp.length !== 6} className="w-full">
              {pending ? 'Verifying OTP…' : 'Verify OTP & Sign In'}
            </Button>
            <button
              type="button"
              onClick={() => { setOtpSent(false); setOtp(''); setDevOtpHint(''); }}
              className="w-full text-center text-xs font-semibold text-slate-400 hover:text-amber-400"
            >
              Change mobile number or resend OTP
            </button>
          </form>
        )
      ) : (
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
              <input id="login-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="demo@eventhive.dev" className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 text-white focus:border-amber-400" />
            </div>
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
              <input id="login-password" type={showPw ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 pr-10 text-white focus:border-amber-400" />
              <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-3 text-slate-400 hover:text-white">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
          </div>
          <Button type="submit" variant="primary" loading={pending} className="w-full">{pending ? 'Signing in…' : 'Sign in with Email'}</Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-slate-400">
        New to EventHive? <Link to="/register" className="font-semibold text-amber-400 hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  useEffect(() => { document.title = 'Create account · EventHive'; }, []);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [pending, setPending] = useState(false);
  const { saveSession } = useAuth();
  const navigate = useNavigate();

  const hasLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (name.trim().length < 2) errs.name = 'Enter at least 2 characters.';
    if (!hasLen || !hasLetter || !hasDigit) errs.password = 'Password must be 8+ characters with a letter and a digit.';
    if (password !== confirm) errs.confirm = 'Passwords do not match.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setPending(true);
    try {
      const data = await authApi.register({ name: name.trim(), email, phone: phone || null, password });
      saveSession(data);
      toast.success(`Welcome, ${data.user.name}!`);
      navigate('/', { replace: true });
    } catch (err) {
      setFieldErrors({ ...err.fieldErrors, email: err.code === 'EMAIL_TAKEN' ? err.message : err.fieldErrors?.email });
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Register with email and optional mobile number">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Full name</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
            <input id="reg-name" type="text" required autoFocus value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 text-white" />
          </div>
          {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
        </div>
        <div>
          <label htmlFor="reg-email" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
            <input id="reg-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 text-white" />
          </div>
          {fieldErrors.email && <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>}
        </div>
        <div>
          <label htmlFor="reg-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Mobile Number (for OTP login)</label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-amber-400" />
            <input id="reg-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" className="w-full rounded-xl border-white/15 bg-[#07090E] pl-10 font-mono text-white" />
          </div>
          {fieldErrors.phone && <p className="mt-1 text-xs text-red-400">{fieldErrors.phone}</p>}
        </div>
        <div>
          <label htmlFor="reg-password" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Password</label>
          <input id="reg-password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
          <p className="mt-1 text-xs text-slate-500">8+ chars {hasLen ? '✓' : '✗'} · letter {hasLetter ? '✓' : '✗'} · number {hasDigit ? '✓' : '✗'}</p>
          {fieldErrors.password && <p className="mt-1 text-xs text-red-400">{fieldErrors.password}</p>}
        </div>
        <div>
          <label htmlFor="reg-confirm" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Confirm password</label>
          <input id="reg-confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
          {fieldErrors.confirm && <p className="mt-1 text-xs text-red-400">{fieldErrors.confirm}</p>}
        </div>
        <Button type="submit" variant="primary" loading={pending} className="w-full">{pending ? 'Creating account…' : 'Create account'}</Button>
        <p className="text-center text-sm text-slate-400">Already registered? <Link to="/login" className="font-semibold text-amber-400 hover:underline">Sign in</Link></p>
      </form>
    </AuthShell>
  );
}
