import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bell,
  ChevronRight,
  FileText,
  HelpCircle,
  MapPin,
  Shield,
  Sparkles,
  Tag,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Primitives';

const PROFILE_STORAGE_KEY = 'eventhive_profile_v1';

export function ProfilePage() {
  useEffect(() => {
    document.title = 'Profile & Edit Profile · EventHive';
  }, []);

  const authCtx = useAuth();
  const currentUser = authCtx?.user || {};

  const [savedProfile, setSavedProfile] = useState(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState(
    () => savedProfile?.phone || currentUser?.phone || '+91 - 9580586781'
  );
  const [email, setEmail] = useState(
    () => savedProfile?.email || currentUser?.email || 'abhishekkanojia029@gmail.com'
  );
  const [firstName, setFirstName] = useState(() => {
    if (savedProfile?.firstName) return savedProfile.firstName;
    const full = (currentUser?.name || '').trim();
    return full ? full.split(/\s+/)[0] : '';
  });
  const [lastName, setLastName] = useState(() => {
    if (savedProfile?.lastName) return savedProfile.lastName;
    const full = (currentUser?.name || '').trim();
    const parts = full ? full.split(/\s+/) : [];
    return parts.length > 1 ? parts.slice(1).join(' ') : '';
  });
  const [birthday, setBirthday] = useState(() => savedProfile?.birthday || '');
  const [identity, setIdentity] = useState(() => savedProfile?.identity || 'Man');
  const [married, setMarried] = useState(() => savedProfile?.married || 'No');
  const [city, setCity] = useState(() => savedProfile?.city || 'Ahmedabad');
  const [addressLine, setAddressLine] = useState(() => savedProfile?.addressLine || '');
  const [pinCode, setPinCode] = useState(() => savedProfile?.pinCode || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => savedProfile?.notificationsEnabled ?? true
  );

  const displayName =
    [firstName.trim(), lastName.trim()].filter(Boolean).join(' ') ||
    currentUser?.name ||
    'Hi!';

  const handleSaveChanges = (e) => {
    e.preventDefault();
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ').trim();
    const nextProfile = {
      phone: phone.trim(),
      email: email.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthday: birthday.trim(),
      identity,
      married,
      city: city.trim() || 'Ahmedabad',
      addressLine: addressLine.trim(),
      pinCode: pinCode.trim(),
      notificationsEnabled,
    };

    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    setSavedProfile(nextProfile);

    if (typeof authCtx?.updateUser === 'function') {
      authCtx.updateUser({ ...currentUser, name: fullName || currentUser?.name, email: email.trim(), phone: phone.trim() });
    } else if (typeof authCtx?.setUser === 'function') {
      authCtx.setUser({ ...currentUser, name: fullName || currentUser?.name, email: email.trim(), phone: phone.trim() });
    }

    setEditing(false);
    toast.success('Profile changes saved.');
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 pb-24">
      <div className="mx-auto max-w-2xl px-4 pt-6 space-y-5">
        {/* Top Header Card */}
        <div className="rounded-2xl border border-white/10 bg-[#0E131F] p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 font-bold text-lg">
              {displayName === 'Hi!' ? 'EH' : displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold text-white truncate">{displayName}</h1>
              <p className="text-xs font-mono text-slate-400 truncate">
                {email} · {city || 'Ahmedabad'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant={editing ? 'secondary' : 'primary'}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>

        {/* Edit Profile Form */}
        {editing && (
          <form onSubmit={handleSaveChanges} className="space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#0E131F] p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                Contact Details
              </h2>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 font-mono text-sm text-white"
                />
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 text-sm text-white"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0E131F] p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                Personal Details
              </h2>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                  First Name*
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter first name here"
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 text-sm text-white"
                />
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                  Last Name*
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter last name here"
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 text-sm text-white"
                />
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                  Birthday (Optional)
                </label>
                <input
                  type="text"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  placeholder="DD/MM/YY"
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 font-mono text-sm text-white"
                />
              </div>

              <div>
                <p className="block font-mono text-xs uppercase text-slate-400 mb-2">
                  Identity (Optional)
                </p>
                <div className="flex gap-2.5">
                  {['Woman', 'Man'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIdentity(opt)}
                      className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                        identity === opt
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-white/15 bg-[#090C14] text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="block font-mono text-xs uppercase text-slate-400 mb-2">
                  Married (Optional)
                </p>
                <div className="flex gap-2.5">
                  {['Yes', 'No'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setMarried(opt)}
                      className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                        married === opt
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-white/15 bg-[#090C14] text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0E131F] p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                Your Saved Addresses
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ahmedabad"
                    className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="380001"
                    className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 font-mono text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-mono text-xs uppercase text-slate-400 mb-1.5">
                  Street / Area
                </label>
                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="CG Road / Navrangpura, Ahmedabad"
                  className="w-full rounded-xl border border-white/15 bg-[#090C14] py-2.5 px-3 text-sm text-white"
                />
              </div>
              <p className="text-xs text-slate-400">
                Supports Indian PIN codes & mobile numbers.
              </p>
            </div>

            <div className="sticky bottom-3 z-20">
              <Button type="submit" variant="primary" className="w-full py-3 text-sm font-bold shadow-xl">
                Save Changes
              </Button>
            </div>
          </form>
        )}

        {/* Primary Account Menu Group */}
        <div className="rounded-2xl border border-white/10 bg-[#0E131F] divide-y divide-white/10 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              const next = !notificationsEnabled;
              setNotificationsEnabled(next);
              toast.success(next ? 'Notifications enabled.' : 'Notifications muted.');
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-white/5 transition"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-100">
              <Bell className="h-4 w-4 text-amber-400" />
              Notifications ({notificationsEnabled ? 'On' : 'Off'})
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </button>

          <Link
            to="/bookings"
            className="px-4 py-3.5 flex items-center justify-between hover:bg-white/5 transition"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-100">
              <Ticket className="h-4 w-4 text-amber-400" />
              Your Bookings & Purchases
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </Link>

          <Link
            to="/events"
            className="px-4 py-3.5 flex items-center justify-between hover:bg-white/5 transition"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-100">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Explore Events in {city || 'Ahmedabad'}
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </Link>

          <Link
            to="/admin"
            className="px-4 py-3.5 flex items-center justify-between hover:bg-white/5 transition"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-100">
              <UserCheck className="h-4 w-4 text-amber-400" />
              Offers, Admin & Gate Check-In
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </Link>
        </div>

        {/* Secondary & Legal Group */}
        <div className="rounded-2xl border border-white/10 bg-[#0E131F] divide-y divide-white/10 overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between text-sm text-slate-300">
            <span className="flex items-center gap-3">
              <Tag className="h-4 w-4 text-slate-400" />
              Active Promo Codes: EARLY20 · FLAT150 · SQUAD4
            </span>
            <MapPin className="h-4 w-4 text-amber-400" />
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between text-sm text-slate-300">
            <span className="flex items-center gap-3">
              <HelpCircle className="h-4 w-4 text-slate-400" />
              Help Centre & Support
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between text-sm text-slate-300">
            <span className="flex items-center gap-3">
              <FileText className="h-4 w-4 text-slate-400" />
              Terms & Conditions
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between text-sm text-slate-300">
            <span className="flex items-center gap-3">
              <Shield className="h-4 w-4 text-slate-400" />
              Privacy Policy
            </span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </div>
        </div>
      </div>
    </div>
  );
}