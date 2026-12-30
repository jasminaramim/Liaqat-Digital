import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Plus,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { Inquiry, NotificationItem, Order, Product, Project, Service, User } from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { buildWhatsAppUrl, formatDate, formatDateTime, formatPKR, statusTextClass } from '../lib/format.ts';

interface CustomerDashboardProps {
  token: string;
  user: User;
  brandName: string;
  onUserUpdated: (user: User) => void;
  onViewPublic: () => void;
  onLogout: () => void;
}

interface CustomerDashboardPayload {
  user: User;
  kpis: {
    activeProjects: number;
    completedProjects: number;
    pendingOrders: number;
    recentInquiries: number;
  };
  projects: Project[];
  orders: Order[];
  inquiries: Inquiry[];
  notifications: NotificationItem[];
  services: Service[];
  products: Product[];
  settings: {
    contactPhone: string;
    whatsappNumber: string;
    contactEmail: string;
  };
}

type TabKey = 'overview' | 'projects' | 'orders' | 'requests' | 'inquiries' | 'notifications' | 'profile';

export function CustomerDashboard({
  token,
  user,
  brandName,
  onUserUpdated,
  onViewPublic,
  onLogout,
}: CustomerDashboardProps) {
  const [tab, setTab] = useState<TabKey>('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [data, setData] = useState<CustomerDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Project note draft
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Service request form
  const [reqServiceId, setReqServiceId] = useState('');
  const [reqTitle, setReqTitle] = useState('');
  const [reqDeadline, setReqDeadline] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [reqBusy, setReqBusy] = useState(false);

  // Support inquiry form
  const [supSubject, setSupSubject] = useState('');
  const [supMessage, setSupMessage] = useState('');
  const [supBusy, setSupBusy] = useState(false);

  // Profile form
  const [profName, setProfName] = useState(user.name);
  const [profPhone, setProfPhone] = useState(user.phone);
  const [profCompany, setProfCompany] = useState(user.company);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<CustomerDashboardPayload>('/api/customer/dashboard', { token });
      setData(res);
      setProfName(res.user.name);
      setProfPhone(res.user.phone);
      setProfCompany(res.user.company);
      if (!reqServiceId && res.services.length > 0) {
        setReqServiceId(res.services[0].id);
      }
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [token, reqServiceId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  }

  async function addProjectNote(projectId: string) {
    const text = (noteDrafts[projectId] || '').trim();
    if (!text) return;
    try {
      await apiRequest(`/api/customer/projects/${projectId}/notes`, {
        method: 'POST',
        token,
        body: { text },
      });
      setNoteDrafts((prev) => ({ ...prev, [projectId]: '' }));
      flash('Note added to project.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post note.');
    }
  }

  async function submitServiceRequest(e: React.FormEvent) {
    e.preventDefault();
    setReqBusy(true);
    try {
      await apiRequest('/api/customer/service-request', {
        method: 'POST',
        token,
        body: {
          serviceId: reqServiceId,
          title: reqTitle,
          description: reqDesc,
          deadline: reqDeadline,
        },
      });
      setReqTitle('');
      setReqDesc('');
      setReqDeadline('');
      flash('Service request submitted. Our team has created your project tracker.');
      await loadData();
      setTab('projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit service request.');
    } finally {
      setReqBusy(false);
    }
  }

  async function submitInquiry(e: React.FormEvent) {
    e.preventDefault();
    setSupBusy(true);
    try {
      await apiRequest('/api/inquiries', {
        method: 'POST',
        body: {
          name: user.name,
          email: user.email,
          phone: user.phone,
          company: user.company,
          subject: supSubject,
          message: supMessage,
          serviceContext: 'Customer Portal Support',
        },
      });
      setSupSubject('');
      setSupMessage('');
      flash('Support message sent to our team.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send support message.');
    } finally {
      setSupBusy(false);
    }
  }

  async function markAllRead() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST', token });
      await loadData();
    } catch {
      // silent
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/api/profile', {
        method: 'PUT',
        token,
        body: { name: profName, phone: profPhone, company: profCompany },
      });
      onUserUpdated(res.user);
      flash('Profile updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/profile/password', {
        method: 'PUT',
        token,
        body: { currentPassword: curPass, newPassword: newPass },
      });
      setCurPass('');
      setNewPass('');
      flash('Password updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change password.');
    }
  }

  const unreadCount = data?.notifications.filter((n) => !n.read).length || 0;

  const navItems: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'projects', label: 'My Projects', icon: Briefcase, count: data?.projects.length },
    { key: 'orders', label: 'Order History', icon: ShoppingBag, count: data?.orders.length },
    { key: 'requests', label: 'Service Requests', icon: Plus },
    { key: 'inquiries', label: 'Support & Inquiries', icon: MessageSquare, count: data?.inquiries.length },
    { key: 'notifications', label: 'Notifications', icon: Bell, count: unreadCount || undefined },
    { key: 'profile', label: 'Profile Settings', icon: UserIcon },
  ];

  const waSupport = buildWhatsAppUrl(
    data?.settings.whatsappNumber || '923459714617',
    `Hello ${brandName} Support, this is ${user.name} (${user.email}). I need assistance regarding my account.`
  );

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0B1224] text-slate-300 lg:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-6">
          <span className="font-display text-base font-bold text-white">{brandName}</span>
        </div>

        <div className="border-b border-white/10 px-6 py-4">
          <p className="text-xs text-slate-400">Customer Portal</p>
          <p className="mt-0.5 truncate font-display text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-slate-400">{user.company || user.email}</p>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Customer dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className={`font-mono text-xs tabular-nums ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          <a
            href={waSupport}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-2.5 rounded-lg bg-emerald-600/20 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp Support
          </a>
          <button
            type="button"
            onClick={onViewPublic}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            View Public Website
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNav && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileNav(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0B1224] text-slate-300 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-display text-base font-bold text-white">{brandName}</span>
              <button type="button" onClick={() => setMobileNav(false)} aria-label="Close menu" className="text-slate-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setTab(item.key);
                      setMobileNav(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                      tab === item.key ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.count !== undefined && <span className="font-mono text-xs tabular-nums">{item.count}</span>}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-3">
              <button type="button" onClick={onViewPublic} className="w-full rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5">
                View Public Website
              </button>
              <button type="button" onClick={onLogout} className="mt-1 w-full rounded-lg px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-500/10">
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs text-slate-500">Customer Portal</p>
              <h1 className="font-display text-base font-bold text-slate-900">
                {navItems.find((n) => n.key === tab)?.label}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('requests')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Request Service
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          {feedback && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {feedback}
            </div>
          )}

          {loading || !data ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="rounded-2xl bg-[#080E1E] p-6 text-white sm:p-7">
                    <p className="text-xs font-medium text-sky-400">Private Client Workspace</p>
                    <h2 className="mt-1 font-display text-2xl font-bold">Welcome back, {data.user.name}</h2>
                    <p className="mt-1 max-w-2xl text-sm text-slate-300">
                      Review active project progress, check your order history, and send requests straight to the Liaqat Digital Agency delivery team.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Active Projects</p>
                      <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">{data.kpis.activeProjects}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Completed Projects</p>
                      <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">{data.kpis.completedProjects}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Pending Orders</p>
                      <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">{data.kpis.pendingOrders}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Recent Inquiries</p>
                      <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">{data.kpis.recentInquiries}</p>
                    </div>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="font-display text-sm font-bold text-slate-900">Active Projects</h3>
                        <button type="button" onClick={() => setTab('projects')} className="text-xs font-semibold text-blue-600 hover:underline">
                          View all
                        </button>
                      </div>
                      {data.projects.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500">No projects assigned yet. Submit a service request to begin.</p>
                      ) : (
                        <div className="mt-4 space-y-4">
                          {data.projects.slice(0, 3).map((p) => (
                            <div key={p.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono text-slate-500">{p.code}</span>
                                <span className={statusTextClass(p.status)}>{p.status}</span>
                              </div>
                              <p className="mt-1 font-display text-sm font-semibold text-slate-900">{p.title}</p>
                              <div className="mt-2 flex items-center gap-3">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${p.progress}%` }} />
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">{p.progress}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="font-display text-sm font-bold text-slate-900">Recent Orders</h3>
                        <button type="button" onClick={() => setTab('orders')} className="text-xs font-semibold text-blue-600 hover:underline">
                          View all
                        </button>
                      </div>
                      {data.orders.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500">No orders placed under this account yet.</p>
                      ) : (
                        <div className="mt-3 divide-y divide-slate-100">
                          {data.orders.slice(0, 4).map((o) => (
                            <div key={o.id} className="flex items-center justify-between py-3 text-sm">
                              <div>
                                <p className="font-mono text-xs font-semibold text-slate-900">{o.orderNumber}</p>
                                <p className="text-xs text-slate-500">{formatDate(o.createdAt)}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-mono text-xs font-semibold tabular-nums text-slate-900">{formatPKR(o.totalPKR)}</p>
                                <p className={`text-xs ${statusTextClass(o.status)}`}>{o.status}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'projects' && (
                <div className="space-y-4">
                  {data.projects.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
                      <p className="text-sm font-medium text-slate-700">No projects yet</p>
                      <button
                        type="button"
                        onClick={() => setTab('requests')}
                        className="mt-3 inline-flex h-9 items-center rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white"
                      >
                        Request Your First Service
                      </button>
                    </div>
                  ) : (
                    data.projects.map((p) => (
                      <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="font-mono">{p.code}</span>
                              <span aria-hidden="true">·</span>
                              <span>{p.serviceTitle}</span>
                              <span aria-hidden="true">·</span>
                              <span>Due {formatDate(p.deadline)}</span>
                            </div>
                            <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{p.title}</h3>
                            <p className="mt-1 max-w-3xl text-sm text-slate-600">{p.description}</p>
                          </div>
                          <div className="text-right">
                            <span className={`text-sm ${statusTextClass(p.status)}`}>{p.status}</span>
                            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                              {formatPKR(p.budgetPKR)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-3">
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${p.progress}%` }} />
                          </div>
                          <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">{p.progress}%</span>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-4">
                          <p className="text-xs font-semibold text-slate-700">Project Updates & Notes ({p.notes.length})</p>
                          <div className="mt-2 space-y-2">
                            {p.notes.map((n) => (
                              <div key={n.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                                <div className="flex items-center justify-between text-slate-500">
                                  <span className="font-semibold text-slate-700">{n.author}</span>
                                  <span>{formatDateTime(n.createdAt)}</span>
                                </div>
                                <p className="mt-1 text-slate-700">{n.text}</p>
                              </div>
                            ))}
                          </div>
                          <div className="mt-3 flex gap-2">
                            <input
                              type="text"
                              value={noteDrafts[p.id] || ''}
                              onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                              placeholder="Add a feedback note or question..."
                              className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => addProjectNote(p.id)}
                              className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-blue-600"
                            >
                              Post Note
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'orders' && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                            No orders found for your account.
                          </td>
                        </tr>
                      ) : (
                        data.orders.map((o) => (
                          <tr key={o.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{o.orderNumber}</td>
                            <td className="px-4 py-3 text-xs text-slate-700">
                              {o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{o.paymentMethod}</td>
                            <td className={`px-4 py-3 text-xs ${statusTextClass(o.status)}`}>{o.status}</td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {formatPKR(o.totalPKR)}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'requests' && (
                <form onSubmit={submitServiceRequest} className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">Request a New Service</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Submitting this form creates a tracked project directly in your account and notifies our admin team.
                  </p>
                  <div className="mt-5 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Select Service</label>
                      <select
                        value={reqServiceId}
                        onChange={(e) => setReqServiceId(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      >
                        {data.services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title} — {s.priceLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Project Title</label>
                        <input
                          type="text"
                          value={reqTitle}
                          onChange={(e) => setReqTitle(e.target.value)}
                          placeholder="e.g., Seasonal Store Launch"
                          className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Target Deadline</label>
                        <input
                          type="date"
                          value={reqDeadline}
                          onChange={(e) => setReqDeadline(e.target.value)}
                          className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Project Brief *</label>
                      <textarea
                        required
                        rows={4}
                        value={reqDesc}
                        onChange={(e) => setReqDesc(e.target.value)}
                        placeholder="Describe your objectives, features, and preferred launch date..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 p-3 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={reqBusy}
                      className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                    >
                      {reqBusy ? 'Submitting...' : 'Submit Service Request'}
                    </button>
                  </div>
                </form>
              )}

              {tab === 'inquiries' && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form onSubmit={submitInquiry} className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                    <h2 className="font-display text-base font-bold text-slate-900">Contact Support</h2>
                    <div className="mt-4 space-y-3">
                      <input
                        type="text"
                        required
                        value={supSubject}
                        onChange={(e) => setSupSubject(e.target.value)}
                        placeholder="Subject *"
                        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      />
                      <textarea
                        required
                        rows={4}
                        value={supMessage}
                        onChange={(e) => setSupMessage(e.target.value)}
                        placeholder="How can our team help you?"
                        className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={supBusy}
                        className="h-10 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                      >
                        {supBusy ? 'Sending...' : 'Send Message'}
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3 lg:col-span-7">
                    {data.inquiries.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                        No support messages yet.
                      </div>
                    ) : (
                      data.inquiries.map((inq) => (
                        <div key={inq.id} className="rounded-xl border border-slate-200 bg-white p-5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-slate-500">{formatDate(inq.createdAt)}</span>
                            <span className={statusTextClass(inq.status)}>{inq.status}</span>
                          </div>
                          <h3 className="mt-1 font-display text-sm font-bold text-slate-900">{inq.subject}</h3>
                          <p className="mt-1 text-sm text-slate-600">{inq.message}</p>
                          {inq.reply && (
                            <div className="mt-3 rounded-lg bg-blue-50 p-3 text-xs text-slate-800">
                              <p className="font-semibold text-blue-700">Agency Reply</p>
                              <p className="mt-1">{inq.reply}</p>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'notifications' && (
                <div className="max-w-3xl space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-600 tabular-nums">{unreadCount} unread notification(s)</p>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead} className="text-xs font-semibold text-blue-600 hover:underline">
                        Mark all as read
                      </button>
                    )}
                  </div>
                  {data.notifications.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                      You are all caught up.
                    </div>
                  ) : (
                    data.notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-4 ${n.read ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50/50'}`}
                      >
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{n.title}</span>
                          <span>{formatDateTime(n.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'profile' && (
                <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
                  <form onSubmit={saveProfile} className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-bold text-slate-900">Account Details</h2>
                    <div className="mt-4 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Email</label>
                        <input type="text" disabled value={data.user.email} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                        <input type="text" required value={profName} onChange={(e) => setProfName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Phone / WhatsApp</label>
                        <input type="text" value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Company</label>
                        <input type="text" value={profCompany} onChange={(e) => setProfCompany(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                      </div>
                      <button type="submit" className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-500">
                        Save Profile
                      </button>
                    </div>
                  </form>

                  <form onSubmit={changePassword} className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-bold text-slate-900">Change Password</h2>
                    <div className="mt-4 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Current Password</label>
                        <input type="password" required value={curPass} onChange={(e) => setCurPass(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">New Password</label>
                        <input type="password" required minLength={6} value={newPass} onChange={(e) => setNewPass(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                      </div>
                      <button type="submit" className="h-10 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-blue-600">
                        Update Password
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
