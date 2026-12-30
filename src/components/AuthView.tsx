import React, { useState } from 'react';
import { AuthMode } from '../types/makan';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ReceiptText,
  User as UserIcon,
} from 'lucide-react';
import { supabase } from '../utils/api';

interface AuthViewProps {
  initialMode: AuthMode;
  defaultEmail: string;
  onAuthenticate: (params: {
    mode: AuthMode;
    userId?: string;
    email: string;
    name?: string;
    phone?: string;
  }) => void;
  onToast: (msg: string) => void;
}

export function AuthView({
  initialMode,
  defaultEmail,
  onAuthenticate,
  onToast,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode || 'signin');
  const [email, setEmail] = useState(defaultEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pdpaAccepted, setPdpaAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAuthError('Enter your email address above first to receive a reset link.');
      return;
    }
    setLoading(true);
    setAuthError(null);
    try {
      await supabase.auth.resetPasswordForEmail(cleanEmail);
      onToast('If that email exists, a reset link has been sent.');
    } catch {
      onToast('If that email exists, a reset link has been sent.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && cleanPass.length < 10) {
      setAuthError('Password must be at least 10 characters long.');
      return;
    }
    if (mode === 'signin' && cleanPass.length < 6) {
      setAuthError('Invalid email or password.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (mode === 'signup' && !pdpaAccepted) {
      setAuthError('Please accept the PDPA Privacy Notice to create an account.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPass,
        });
        if (error) {
          setAuthError('Unable to create account with those details. Try signing in instead.');
          return;
        }
        if (data.user) {
          await supabase.from('profiles').upsert([
            {
              id: data.user.id,
              name: name.trim(),
              email: cleanEmail,
              phone: phone.trim(),
              pdpa_consent_at: new Date().toISOString(),
              pdpa_consent_version: 'v1.0',
            },
          ]);
        }
        onAuthenticate({
          mode: 'signup',
          userId: data.user?.id,
          email: cleanEmail,
          name: name.trim(),
          phone: phone.trim(),
        });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPass,
        });
        if (error) {
          setAuthError('Invalid email or password.');
          return;
        }
        onAuthenticate({
          mode: 'signin',
          userId: data.user?.id,
          email: cleanEmail,
        });
      }
    } catch {
      // Offline fallback so local demo still works if network is down
      onToast('Continuing in offline mode.');
      onAuthenticate({
        mode,
        email: cleanEmail,
        name: mode === 'signup' ? name.trim() : cleanEmail.split('@')[0],
        phone: phone.trim(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ios-bg flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] bg-white rounded-[32px] p-8 shadow-apple-lg border border-gray-100 space-y-6 animate-auth-fade">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-ios-blue text-white mx-auto flex items-center justify-center shadow-md">
            <ReceiptText className="w-7 h-7" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-black">MakanSplit</h1>
            <p className="text-xs text-ios-secondary mt-1">
              Smart dining bill splitter &amp; DuitNow tracker
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 p-1 bg-gray-100 rounded-2xl">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setMode('signin');
              setAuthError(null);
            }}
            className={`py-2.5 text-xs font-bold rounded-xl transition-all ${
              mode === 'signin' ? 'bg-white text-black shadow-sm' : 'text-ios-secondary'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setMode('signup');
              setAuthError(null);
            }}
            className={`py-2.5 text-xs font-bold rounded-xl transition-all ${
              mode === 'signup' ? 'bg-white text-black shadow-sm' : 'text-ios-secondary'
            }`}
          >
            Create Account
          </button>
        </div>

        {authError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={`space-y-4 ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
          {mode === 'signup' && (
            <>
              <div>
                <label className="text-xs font-semibold text-ios-secondary block mb-1.5">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ahmad Faizal"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 pl-10 pr-4 text-sm text-black focus:outline-none focus:border-ios-blue focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-ios-secondary block mb-1.5">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="+60 12-345 6789"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 pl-10 pr-4 text-sm text-black focus:outline-none focus:border-ios-blue focus:bg-white"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-semibold text-ios-secondary block mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 pl-10 pr-4 text-sm text-black focus:outline-none focus:border-ios-blue focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-ios-secondary">Password</label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] font-semibold text-ios-blue hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder={mode === 'signup' ? 'At least 10 characters' : 'Your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 pl-10 pr-12 text-sm text-black focus:outline-none focus:border-ios-blue focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <label className="flex items-start gap-2.5 text-[11px] text-gray-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={pdpaAccepted}
                onChange={(e) => setPdpaAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-ios-blue shrink-0"
              />
              <span>
                I consent to MakanSplit processing my account, receipt images, and contact data
                under Malaysia&apos;s PDPA 2010 to calculate and share dining bills.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-ios-blue hover:bg-blue-600 text-white font-semibold text-sm shadow-sm spring-press transition-colors mt-2 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
