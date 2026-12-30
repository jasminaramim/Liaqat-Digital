import { useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, ShieldCheck, UserCheck, Users } from 'lucide-react';
import type { User, UserRole } from '../types.ts';
import { apiRequest } from '../lib/api.ts';

interface AuthViewProps {
  initialMode: 'login' | 'register';
  hintRole?: UserRole;
  brandName: string;
  onSuccess: (token: string, user: User) => void;
  onBack: () => void;
}

const DEMO_ACCOUNTS = [
  {
    role: 'super_admin' as UserRole,
    label: 'Super Admin',
    email: 'admin@liaqatdigital.com',
    password: 'Admin@2026',
    desc: 'Full platform control, CMS editor, roles & analytics',
    icon: ShieldCheck,
  },
  {
    role: 'admin' as UserRole,
    label: 'Admin / Staff',
    email: 'staff@liaqatdigital.com',
    password: 'Staff@2026',
    desc: 'Manage projects, orders, products, services & inquiries',
    icon: UserCheck,
  },
  {
    role: 'customer' as UserRole,
    label: 'Customer',
    email: 'sara@crescentwear.pk',
    password: 'Client@2026',
    desc: 'Private portal for projects, orders, notes & requests',
    icon: Users,
  },
];

export function AuthView({ initialMode, hintRole, brandName, onSuccess, onBack }: AuthViewProps) {
  const defaultDemo = hintRole ? DEMO_ACCOUNTS.find((a) => a.role === hintRole) : undefined;
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(defaultDemo?.email || '');
  const [password, setPassword] = useState(defaultDemo?.password || '');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        onSuccess(res.token, res.user);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: { name, email, password, phone, company },
        });
        onSuccess(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function quickLogin(acc: typeof DEMO_ACCOUNTS[number]) {
    setMode('login');
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: { email: acc.email, password: acc.password },
      });
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080E1E] text-white">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Website
          </button>
          <span className="font-display text-sm font-bold text-white">{brandName}</span>
        </div>

        <div className="my-auto grid gap-10 py-10 lg:grid-cols-12">
          {/* Left Panel: Demo Access Guide */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-semibold text-sky-400">Role-Based Access Control</p>
            <h1 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Explore the Customer Portal and Super Admin Console
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
              Use any demo account below for instant access, or register a brand-new customer profile to test the full onboarding workflow.
            </p>

            <div className="mt-8 space-y-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={busy}
                    onClick={() => quickLogin(acc)}
                    className="group flex w-full items-start justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-left transition-colors hover:border-blue-500/60 hover:bg-white/[0.07] disabled:opacity-60"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-sky-400">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-semibold text-white">{acc.label}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{acc.desc}</p>
                        <p className="mt-1.5 font-mono text-xs text-sky-300">
                          {acc.email} · {acc.password}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-white" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Sign In / Register Form */}
          <div className="flex items-center lg:col-span-6">
            <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-semibold transition-colors ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-semibold transition-colors ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Register Account
                </button>
              </div>

              <div className="mt-6">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {mode === 'login' ? 'Welcome back' : 'Create your customer account'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {mode === 'login'
                    ? 'Enter your credentials to open your dashboard.'
                    : 'Track active projects, order products, and submit service requests.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700">
                        Full Name *
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ali Hassan"
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="auth-phone" className="block text-xs font-semibold text-slate-700">
                          Phone / WhatsApp
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+92 300 0000000"
                          className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                      </div>
                      <div>
                        <label htmlFor="auth-company" className="block text-xs font-semibold text-slate-700">
                          Business / Brand
                        </label>
                        <input
                          id="auth-company"
                          type="text"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder="Company Name"
                          className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
                    Email Address *
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.pk"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700">
                    Password *
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In to Portal' : 'Create Account'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
