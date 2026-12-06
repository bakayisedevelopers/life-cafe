import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  registerStaffAccount,
  resendVerificationEmail,
  sendPasswordReset,
  signInStaff,
  signOutStaff,
  submitStaffAccessRequest,
} from '../firebase';
import type { StaffAccessRequestRecord } from '../types';
import { LifeCafeLogo } from './Logo';
import { ZebraHeaderBorder } from './ZebraBorder';

interface AuthGateProps {
  user: User | null;
  authLoading: boolean;
  isStaffAuthorized: boolean;
  accessRequest: StaffAccessRequestRecord | null;
  onRefreshStatus: () => Promise<void>;
}

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No account found with that email. Switch to Create Account to register.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password authentication is not yet enabled in Firebase Console → Authentication → Sign-in method.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes before trying again.';
  }
  return raw;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  user,
  authLoading,
  isStaffAuthorized,
  accessRequest,
  onRefreshStatus,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <LifeCafeLogo size="lg" />
          <p className="text-xs font-mono uppercase tracking-widest text-zinc-500">
            Checking Staff Session...
          </p>
        </div>
      </div>
    );
  }

  // Signed in, but email not yet verified
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl shadow-lg overflow-hidden">
          <ZebraHeaderBorder height="14px" />
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <LifeCafeLogo size="md" />
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-mono text-[10px] font-bold uppercase">
                Email Verification
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-serif text-2xl font-bold text-zinc-900">
                Verify Your Email Address
              </h1>
              <p className="text-xs text-zinc-600 leading-relaxed font-sans">
                We sent a verification link to{' '}
                <strong className="text-zinc-900">{user.email}</strong>. Open the link in your inbox, then click refresh below to unlock the Life Café Staff portal.
              </p>
            </div>

            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{infoMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                onClick={async () => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setSubmitting(true);
                  try {
                    await onRefreshStatus();
                  } catch (err) {
                    setErrorMsg(formatAuthError(err));
                  } finally {
                    setSubmitting(false);
                  }
                }}
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                I've Verified — Refresh Access
              </button>

              <button
                onClick={async () => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setSubmitting(true);
                  try {
                    await resendVerificationEmail(user);
                    setInfoMsg('Verification email resent! Please check your inbox and spam folder.');
                  } catch (err) {
                    setErrorMsg(formatAuthError(err));
                  } finally {
                    setSubmitting(false);
                  }
                }}
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs border border-zinc-200 flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                Resend Verification Email
              </button>

              <button
                onClick={() => signOutStaff()}
                className="w-full py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out / switch account
              </button>
            </div>
          </div>
          <ZebraHeaderBorder height="14px" />
        </div>
      </div>
    );
  }

  // Signed in & verified, but not yet authorized in /admins/{uid}
  if (user && user.emailVerified && !isStaffAuthorized) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl shadow-lg overflow-hidden">
          <ZebraHeaderBorder height="14px" />
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <LifeCafeLogo size="md" />
              <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-800 font-mono text-[10px] font-bold uppercase border border-zinc-200">
                Approval Needed
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-serif text-2xl font-bold text-zinc-900">
                Staff Access Pending
              </h1>
              <p className="text-xs text-zinc-600 leading-relaxed font-sans">
                Your email (<strong className="text-zinc-900">{user.email}</strong>) is verified, but this account has not been granted Life Café Staff permissions yet.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-100 border border-zinc-200 space-y-1 text-xs">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block font-bold">
                Your Account UID
              </span>
              <code className="font-mono text-[11px] text-zinc-900 break-all select-all block">
                {user.uid}
              </code>
            </div>

            {accessRequest ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    Request Status: {accessRequest.status.toUpperCase()}
                  </p>
                  <p className="mt-0.5 text-[11px]">
                    Ask an authorized manager ({BOOTSTRAPPED_OWNER_EMAIL}) to approve your request in People → Access, then click refresh.
                  </p>
                </div>
              </div>
            ) : (
              <button
                onClick={async () => {
                  setErrorMsg(null);
                  setSubmitting(true);
                  try {
                    await submitStaffAccessRequest(user);
                    await onRefreshStatus();
                    setInfoMsg('Access request sent to Life Café managers.');
                  } catch (err) {
                    setErrorMsg(formatAuthError(err));
                  } finally {
                    setSubmitting(false);
                  }
                }}
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Submitting Request...' : 'Request Staff Access'}
              </button>
            )}

            {infoMsg && (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                {infoMsg}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
              <button
                onClick={() => onRefreshStatus()}
                className="text-xs font-bold text-zinc-900 hover:underline flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Status
              </button>
              <button
                onClick={() => signOutStaff()}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
          <ZebraHeaderBorder height="14px" />
        </div>
      </div>
    );
  }

  // Sign In / Create Account / Reset Password View
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signInStaff(email, password);
      } else if (mode === 'signup') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        await registerStaffAccount(name, email, password);
        setInfoMsg('Account created! Please check your email for a verification link.');
      } else {
        await sendPasswordReset(email);
        setInfoMsg('Password reset link sent to your email address.');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl shadow-xl overflow-hidden">
        <ZebraHeaderBorder height="14px" />

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LifeCafeLogo size="md" />
              <div className="border-l border-zinc-200 pl-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 block">
                  life-cafe-life
                </span>
                <h1 className="font-serif text-lg font-bold text-zinc-900 leading-tight">
                  Staff Studio
                </h1>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-black text-white font-mono text-[10px] font-bold uppercase">
              Staff Portal
            </span>
          </div>

          {/* Mode Tabs */}
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 border border-zinc-200">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`py-2 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                  mode === 'signin'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`py-2 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                  mode === 'signup'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Create Account
              </button>
            </div>
          )}

          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-bold text-zinc-900">
              {mode === 'signin'
                ? 'Welcome back'
                : mode === 'signup'
                ? 'Create Staff Account'
                : 'Reset Password'}
            </h2>
            <p className="text-xs text-zinc-600 font-sans">
              {mode === 'signin'
                ? 'Sign in with your verified email to manage menus, drinks, and services.'
                : mode === 'signup'
                ? 'Register with your email address to access the Life Café Staff portal.'
                : 'Enter your email address and we will send you a password reset link.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. David Naidoo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="you@lifecafe.co.za"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-zinc-800">
                    Password *
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-black text-white font-extrabold text-sm hover:bg-zinc-800 disabled:opacity-60 transition-colors shadow-sm"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In to Staff Portal'
                : mode === 'signup'
                ? 'Create Account & Send Verification'
                : 'Send Reset Link'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="w-full text-center text-xs font-semibold text-zinc-600 hover:text-zinc-900"
              >
                Back to Sign In
              </button>
            )}
          </form>
        </div>

        <ZebraHeaderBorder height="14px" />
      </div>
    </div>
  );
};
