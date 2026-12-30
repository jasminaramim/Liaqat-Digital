import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Briefcase,
  Edit3,
  ExternalLink,
  FolderKanban,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminOverviewData,
  Category,
  FaqItem,
  Inquiry,
  InquiryStatus,
  MediaAsset,
  Order,
  OrderStatus,
  PortfolioItem,
  PricingPlan,
  Product,
  Project,
  ProjectStatus,
  Service,
  Testimonial,
  User,
  UserRole,
  WebsiteSettings,
} from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { buildWhatsAppUrl, formatDate, formatDateTime, formatPKR, roleLabel, safeExternalUrl, statusTextClass } from '../lib/format.ts';
import { AdminCmsPanel } from './AdminCmsPanel.tsx';
import { MediaFrame } from './MediaFrame.tsx';

interface AdminDashboardProps {
  token: string;
  user: User;
  onUserUpdated: (user: User) => void;
  onPublicDataChanged: () => Promise<void>;
  onViewPublic: () => void;
  onLogout: () => void;
}

type AdminSection =
  | 'overview'
  | 'users'
  | 'services'
  | 'products'
  | 'categories'
  | 'portfolio'
  | 'projects'
  | 'orders'
  | 'inquiries'
  | 'cms'
  | 'settings';

const CHART_COLORS = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444'];

export function AdminDashboard({
  token,
  user,
  onUserUpdated,
  onPublicDataChanged,
  onViewPublic,
  onLogout,
}: AdminDashboardProps) {
  const isSuperAdmin = user.role === 'super_admin';
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Server data
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);

  // Filters
  const [orderFilter, setOrderFilter] = useState('All');
  const [inquiryFilter, setInquiryFilter] = useState('All');
  const [productQuery, setProductQuery] = useState('');

  // Product modal
  const [prodModal, setProdModal] = useState(false);
  const [editProdId, setEditProdId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    category: 'Skincare',
    description: '',
    pricePKR: '',
    compareAtPKR: '',
    stock: '25',
    sku: '',
    imageUrl: '',
    accentTone: '#1E3A8A',
    published: true,
    featured: false,
  });

  // Service modal
  const [srvModal, setSrvModal] = useState(false);
  const [editSrvId, setEditSrvId] = useState<string | null>(null);
  const [srvForm, setSrvForm] = useState({
    title: '',
    category: 'Web Development',
    description: '',
    deliverables: '',
    pricePKR: '',
    priceLabel: '',
    turnaround: '2 weeks',
    imageUrl: '',
    published: true,
  });

  // Portfolio modal
  const [pfModal, setPfModal] = useState(false);
  const [editPfId, setEditPfId] = useState<string | null>(null);
  const [pfForm, setPfForm] = useState({
    title: '',
    client: '',
    category: 'Web Platforms',
    summary: '',
    metric: '',
    completedYear: '2026',
    imageUrl: '',
    accentTone: '#0F172A',
  });

  // Project modal
  const [prjModal, setPrjModal] = useState(false);
  const [prjForm, setPrjForm] = useState({
    title: '',
    customerId: '',
    serviceTitle: 'Custom Business Website Development',
    description: '',
    budgetPKR: '85000',
    deadline: '2027-01-30',
    status: 'Pending' as ProjectStatus,
    progress: '10',
  });
  const [prjNoteDrafts, setPrjNoteDrafts] = useState<Record<string, string>>({});

  // User add modal (Super Admin)
  const [usrModal, setUsrModal] = useState(false);
  const [usrForm, setUsrForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    role: 'customer' as UserRole,
    password: '',
  });

  // Category add form
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'product' | 'service' | 'portfolio'>('product');

  // Inquiry reply drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    try {
      const [
        ov,
        us,
        sv,
        pr,
        ct,
        pf,
        pj,
        od,
        iq,
        st,
        ts,
        fq,
        pl,
        md,
      ] = await Promise.all([
        apiRequest<AdminOverviewData>('/api/admin/overview', { token }),
        apiRequest<{ users: User[] }>('/api/admin/users', { token }),
        apiRequest<{ services: Service[] }>('/api/admin/services', { token }),
        apiRequest<{ products: Product[] }>('/api/admin/products', { token }),
        apiRequest<{ categories: Category[] }>('/api/admin/categories', { token }),
        apiRequest<{ portfolio: PortfolioItem[] }>('/api/admin/portfolio', { token }),
        apiRequest<{ projects: Project[] }>('/api/admin/projects', { token }),
        apiRequest<{ orders: Order[] }>('/api/admin/orders', { token }),
        apiRequest<{ inquiries: Inquiry[] }>('/api/admin/inquiries', { token }),
        apiRequest<{ settings: WebsiteSettings }>('/api/admin/cms/settings', { token }),
        apiRequest<{ testimonials: Testimonial[] }>('/api/admin/cms/testimonials', { token }),
        apiRequest<{ faqs: FaqItem[] }>('/api/admin/cms/faqs', { token }),
        apiRequest<{ pricingPlans: PricingPlan[] }>('/api/admin/cms/pricing', { token }),
        apiRequest<{ mediaAssets: MediaAsset[] }>('/api/admin/cms/media', { token }),
      ]);
      setOverview(ov);
      setUsers(us.users);
      setServices(sv.services);
      setProducts(pr.products);
      setCategories(ct.categories);
      setPortfolio(pf.portfolio);
      setProjects(pj.projects);
      setOrders(od.orders);
      setInquiries(iq.inquiries);
      setSettings(st.settings);
      setTestimonials(ts.testimonials);
      setFaqs(fq.faqs);
      setPricingPlans(pl.pricingPlans);
      setMediaAssets(md.mediaAssets);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  }

  function reportErr(msg: string) {
    setError(msg);
    setTimeout(() => setError(''), 5000);
  }

  async function syncBoth() {
    await Promise.all([loadAll(), onPublicDataChanged()]);
  }

  // --- Product Handlers ---
  function openNewProduct() {
    setEditProdId(null);
    setProdForm({
      name: '',
      category: 'Skincare',
      description: '',
      pricePKR: '',
      compareAtPKR: '',
      stock: '25',
      sku: '',
      imageUrl: '',
      accentTone: '#1E3A8A',
      published: true,
      featured: false,
    });
    setProdModal(true);
  }

  function openEditProduct(p: Product) {
    setEditProdId(p.id);
    setProdForm({
      name: p.name,
      category: p.category,
      description: p.description,
      pricePKR: String(p.pricePKR),
      compareAtPKR: p.compareAtPKR ? String(p.compareAtPKR) : '',
      stock: String(p.stock),
      sku: p.sku,
      imageUrl: p.imageUrl,
      accentTone: p.accentTone || '#1E3A8A',
      published: p.published,
      featured: p.featured,
    });
    setProdModal(true);
  }

  async function submitProduct(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        pricePKR: Number(prodForm.pricePKR),
        compareAtPKR: Number(prodForm.compareAtPKR || 0),
        stock: Number(prodForm.stock || 0),
      };
      if (editProdId) {
        await apiRequest(`/api/admin/products/${editProdId}`, { method: 'PUT', token, body: payload });
        flash('Product updated on storefront.');
      } else {
        await apiRequest('/api/admin/products', { method: 'POST', token, body: payload });
        flash('New product added to storefront.');
      }
      setProdModal(false);
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to save product.');
    }
  }

  async function deleteProduct(id: string) {
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', token });
      flash('Product deleted.');
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  }

  async function toggleProductPublish(p: Product) {
    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        token,
        body: { published: !p.published },
      });
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Failed to toggle visibility.');
    }
  }

  // --- Service Handlers ---
  function openNewService() {
    setEditSrvId(null);
    setSrvForm({
      title: '',
      category: 'Web Development',
      description: '',
      deliverables: 'Responsive UI, WhatsApp integration, Admin panel',
      pricePKR: '55000',
      priceLabel: 'From PKR 55,000',
      turnaround: '2 weeks',
      imageUrl: '',
      published: true,
    });
    setSrvModal(true);
  }

  function openEditService(s: Service) {
    setEditSrvId(s.id);
    setSrvForm({
      title: s.title,
      category: s.category,
      description: s.description,
      deliverables: s.deliverables.join(', '),
      pricePKR: String(s.pricePKR),
      priceLabel: s.priceLabel,
      turnaround: s.turnaround,
      imageUrl: s.imageUrl,
      published: s.published,
    });
    setSrvModal(true);
  }

  async function submitService(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        ...srvForm,
        pricePKR: Number(srvForm.pricePKR || 0),
        deliverables: srvForm.deliverables.split(',').map((d) => d.trim()).filter(Boolean),
      };
      if (editSrvId) {
        await apiRequest(`/api/admin/services/${editSrvId}`, { method: 'PUT', token, body: payload });
        flash('Service updated.');
      } else {
        await apiRequest('/api/admin/services', { method: 'POST', token, body: payload });
        flash('New service published.');
      }
      setSrvModal(false);
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to save service.');
    }
  }

  async function deleteService(id: string) {
    try {
      await apiRequest(`/api/admin/services/${id}`, { method: 'DELETE', token });
      flash('Service deleted.');
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to delete service.');
    }
  }

  // --- Portfolio Handlers ---
  function openNewPortfolio() {
    setEditPfId(null);
    setPfForm({
      title: '',
      client: '',
      category: 'Web Platforms',
      summary: '',
      metric: '',
      completedYear: '2026',
      imageUrl: '',
      accentTone: '#0F172A',
    });
    setPfModal(true);
  }

  function openEditPortfolio(p: PortfolioItem) {
    setEditPfId(p.id);
    setPfForm({
      title: p.title,
      client: p.client,
      category: p.category,
      summary: p.summary,
      metric: p.metric,
      completedYear: p.completedYear,
      imageUrl: p.imageUrl,
      accentTone: p.accentTone || '#0F172A',
    });
    setPfModal(true);
  }

  async function submitPortfolio(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editPfId) {
        await apiRequest(`/api/admin/portfolio/${editPfId}`, { method: 'PUT', token, body: pfForm });
        flash('Portfolio case study updated.');
      } else {
        await apiRequest('/api/admin/portfolio', { method: 'POST', token, body: pfForm });
        flash('Portfolio case study added.');
      }
      setPfModal(false);
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to save portfolio item.');
    }
  }

  async function deletePortfolio(id: string) {
    try {
      await apiRequest(`/api/admin/portfolio/${id}`, { method: 'DELETE', token });
      flash('Portfolio item deleted.');
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to delete portfolio item.');
    }
  }

  // --- Category Handlers ---
  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await apiRequest('/api/admin/categories', { method: 'POST', token, body: { name: catName, type: catType } });
      setCatName('');
      flash('Category added.');
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to add category.');
    }
  }

  async function deleteCategory(id: string) {
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE', token });
      flash('Category removed.');
      await syncBoth();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to remove category.');
    }
  }

  // --- Project Handlers ---
  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/projects', {
        method: 'POST',
        token,
        body: {
          ...prjForm,
          budgetPKR: Number(prjForm.budgetPKR || 0),
          progress: Number(prjForm.progress || 0),
        },
      });
      setPrjModal(false);
      flash('Customer project created and assigned.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to create project.');
    }
  }

  async function updateProject(id: string, patch: { status?: ProjectStatus; progress?: number }) {
    try {
      await apiRequest(`/api/admin/projects/${id}`, { method: 'PUT', token, body: patch });
      flash('Project updated.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to update project.');
    }
  }

  async function addAdminProjectNote(id: string) {
    const text = (prjNoteDrafts[id] || '').trim();
    if (!text) return;
    try {
      await apiRequest(`/api/admin/projects/${id}/notes`, { method: 'POST', token, body: { text } });
      setPrjNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      flash('Note posted and customer notified.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to add note.');
    }
  }

  // --- Order Handlers ---
  async function updateOrderStatus(id: string, status: OrderStatus) {
    try {
      await apiRequest(`/api/admin/orders/${id}`, { method: 'PUT', token, body: { status } });
      flash(`Order updated to ${status}.`);
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to update order.');
    }
  }

  // --- Inquiry Handlers ---
  async function updateInquiry(id: string, status: InquiryStatus, reply?: string) {
    try {
      await apiRequest(`/api/admin/inquiries/${id}`, { method: 'PUT', token, body: { status, reply } });
      setReplyDrafts((prev) => ({ ...prev, [id]: '' }));
      flash('Inquiry updated.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to update inquiry.');
    }
  }

  async function deleteInquiry(id: string) {
    try {
      await apiRequest(`/api/admin/inquiries/${id}`, { method: 'DELETE', token });
      flash('Inquiry deleted.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to delete inquiry.');
    }
  }

  // --- User Handlers ---
  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', { method: 'POST', token, body: usrForm });
      setUsrModal(false);
      setUsrForm({ name: '', email: '', phone: '', company: '', role: 'customer', password: '' });
      flash('User created.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to create user.');
    }
  }

  async function toggleUserActive(u: User) {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, { method: 'PUT', token, body: { active: !u.active } });
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to update user status.');
    }
  }

  async function changeUserRole(u: User, role: UserRole) {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, { method: 'PUT', token, body: { role } });
      flash(`${u.name} role changed to ${roleLabel(role)}.`);
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to update role.');
    }
  }

  async function deleteUser(id: string) {
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE', token });
      flash('User deleted.');
      await loadAll();
    } catch (err) {
      reportErr(err instanceof Error ? err.message : 'Unable to delete user.');
    }
  }

  const customers = useMemo(() => users.filter((u) => u.role === 'customer'), [users]);
  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }, [products, productQuery]);
  const filteredOrders = useMemo(
    () => (orderFilter === 'All' ? orders : orders.filter((o) => o.status === orderFilter)),
    [orders, orderFilter]
  );
  const filteredInquiries = useMemo(
    () => (inquiryFilter === 'All' ? inquiries : inquiries.filter((i) => i.status === inquiryFilter)),
    [inquiries, inquiryFilter]
  );

  const navItems: Array<{ key: AdminSection; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'users', label: 'Users', icon: Users, count: users.length },
    { key: 'services', label: 'Services', icon: Briefcase, count: services.length },
    { key: 'products', label: 'Products', icon: Package, count: products.length },
    { key: 'categories', label: 'Categories', icon: Tag, count: categories.length },
    { key: 'portfolio', label: 'Portfolio', icon: Layers, count: portfolio.length },
    { key: 'projects', label: 'Projects', icon: FolderKanban, count: projects.length },
    { key: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length },
    { key: 'inquiries', label: 'Inquiries', icon: MessageSquare, count: overview?.kpis.newInquiries || undefined },
    { key: 'cms', label: 'CMS Editor', icon: Globe },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#080E1E] text-slate-300 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
          <img
            src={safeExternalUrl(settings?.logoImageUrl || '/assets/aistudio/image_02c8c294.png')}
            alt="TDZ logo"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full object-cover ring-1 ring-amber-400/50"
          />
          <span className="truncate font-display text-base font-bold text-white">
            {settings?.logoText || 'Liaqat Digital'}
          </span>
        </div>

        <div className="border-b border-white/10 px-6 py-3.5">
          <p className="text-xs text-sky-400">{roleLabel(user.role)}</p>
          <p className="mt-0.5 truncate font-display text-sm font-semibold text-white">{user.name}</p>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Admin navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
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

        <div className="space-y-1.5 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={onViewPublic}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            View Live Website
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
          <aside className="relative z-10 flex w-72 flex-col bg-[#080E1E] text-slate-300 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-display text-base font-bold text-white">{settings?.logoText || 'Liaqat Digital'}</span>
              <button type="button" onClick={() => setMobileNav(false)} aria-label="Close navigation" className="text-slate-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSection(item.key);
                      setMobileNav(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                      section === item.key ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'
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
                View Live Website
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
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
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
              <p className="text-xs text-slate-500">
                {roleLabel(user.role)} · Management Console
              </p>
              <h1 className="font-display text-base font-bold text-slate-900">
                {navItems.find((n) => n.key === section)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onViewPublic}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Live Site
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

          {loading || !overview || !settings ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : (
            <>
              {/* ---------------- OVERVIEW ---------------- */}
              {section === 'overview' && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Total Revenue</p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                        {formatPKR(overview.kpis.totalRevenuePKR)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Combined orders & active project budgets</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Total Customers</p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                        {overview.kpis.totalCustomers}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Registered customer portal accounts</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Active Projects</p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-blue-600">
                        {overview.kpis.activeProjects}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Pending, In Progress, or Review</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Completed Projects</p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                        {overview.kpis.completedProjects}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Delivered milestones</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Pending Orders</p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700">
                        {overview.kpis.pendingOrders}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Awaiting fulfillment or dispatch</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">New Inquiries</p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                        {overview.kpis.newInquiries}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Fresh contact form submissions</p>
                    </div>
                  </div>

                  {/* Charts */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
                      <h2 className="font-display text-sm font-bold text-slate-900">Revenue Analytics (PKR)</h2>
                      <p className="text-xs text-slate-500">6-month combined agency & storefront performance</p>
                      <div className="mt-4 h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={overview.revenueSeries}>
                            <defs>
                              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                                <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748B' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                            <Tooltip
                              formatter={(val) => [formatPKR(Number(val ?? 0)), 'Revenue']}
                              contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }}
                            />
                            <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2.5} fill="url(#revGrad)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
                      <h2 className="font-display text-sm font-bold text-slate-900">Order Breakdown</h2>
                      <p className="text-xs text-slate-500">Orders grouped by live status</p>
                      <div className="mt-4 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={overview.orderStatusBreakdown}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={52}
                              outerRadius={78}
                              paddingAngle={3}
                            >
                              {overview.orderStatusBreakdown.map((entry, idx) => (
                                <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                        {overview.orderStatusBreakdown.map((entry, idx) => (
                          <div key={entry.name} className="flex items-center justify-between px-1">
                            <span className="truncate text-slate-600">{entry.name}</span>
                            <span className="font-mono font-semibold tabular-nums" style={{ color: CHART_COLORS[idx % CHART_COLORS.length] }}>
                              {entry.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Project Bar Chart + Recent Activities & Orders */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h2 className="font-display text-sm font-bold text-slate-900">Recent Orders</h2>
                        <button type="button" onClick={() => setSection('orders')} className="text-xs font-semibold text-blue-600 hover:underline">
                          Manage orders
                        </button>
                      </div>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-100 text-slate-500">
                            <tr>
                              <th className="py-2 pr-3">Order</th>
                              <th className="py-2 pr-3">Customer</th>
                              <th className="py-2 pr-3">Status</th>
                              <th className="py-2 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {overview.recentOrders.map((o) => (
                              <tr key={o.id}>
                                <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">{o.orderNumber}</td>
                                <td className="py-2.5 pr-3 text-slate-700">{o.customerName}</td>
                                <td className={`py-2.5 pr-3 ${statusTextClass(o.status)}`}>{o.status}</td>
                                <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                                  {formatPKR(o.totalPKR)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-6 h-44 w-full border-t border-slate-100 pt-4">
                        <p className="mb-2 text-xs font-semibold text-slate-600">Projects by Status</p>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={overview.projectStatusBreakdown}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                            <Bar dataKey="value" fill="#0F172A" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
                      <h2 className="border-b border-slate-100 pb-3 font-display text-sm font-bold text-slate-900">
                        Recent Activities
                      </h2>
                      <ul className="mt-3 divide-y divide-slate-100">
                        {overview.recentActivities.map((act) => (
                          <li key={act.id} className="py-2.5 text-xs">
                            <p className="text-slate-800">
                              <span className="font-semibold">{act.actor}</span> {act.action.toLowerCase()}:{' '}
                              <span className="font-medium text-slate-900">{act.entity}</span>
                            </p>
                            <p className="mt-0.5 text-slate-400">{formatDateTime(act.timestamp)}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- USERS ---------------- */}
              {section === 'users' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-600 tabular-nums">{users.length} registered account(s)</p>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => setUsrModal(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add User
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">User</th>
                          <th className="px-4 py-3">Company</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{u.name}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{u.company || '—'}</td>
                            <td className="px-4 py-3">
                              {isSuperAdmin && u.id !== user.id ? (
                                <select
                                  value={u.role}
                                  onChange={(e) => changeUserRole(u, e.target.value as UserRole)}
                                  className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                                >
                                  <option value="customer">Customer</option>
                                  <option value="admin">Admin / Staff</option>
                                  <option value="super_admin">Super Admin</option>
                                </select>
                              ) : (
                                <span className="text-xs font-medium text-slate-700">{roleLabel(u.role)}</span>
                              )}
                            </td>
                            <td className={`px-4 py-3 text-xs ${u.active ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}`}>
                              {u.active ? 'Active' : 'Inactive'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                {u.id !== user.id && (
                                  <button
                                    type="button"
                                    onClick={() => toggleUserActive(u)}
                                    className="text-xs font-medium text-blue-600 hover:underline"
                                  >
                                    {u.active ? 'Deactivate' : 'Activate'}
                                  </button>
                                )}
                                {isSuperAdmin && u.id !== user.id && (
                                  <button
                                    type="button"
                                    onClick={() => deleteUser(u.id)}
                                    aria-label={`Delete ${u.name}`}
                                    className="text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- SERVICES ---------------- */}
              {section === 'services' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-600 tabular-nums">{services.length} services configured</p>
                    <button
                      type="button"
                      onClick={openNewService}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Service
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Service</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Price</th>
                          <th className="px-4 py-3">Turnaround</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {services.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={safeExternalUrl(s.imageUrl || '/src/assets/images/agency_digital_showcase_1798620748695.jpg')}
                                  alt={s.title}
                                  referrerPolicy="no-referrer"
                                  className="h-10 w-12 shrink-0 rounded-md border border-slate-200 object-cover"
                                />
                                <div>
                                  <p className="font-semibold text-slate-900">{s.title}</p>
                                  <p className="line-clamp-1 max-w-sm text-xs text-slate-500">{s.description}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{s.category}</td>
                            <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-slate-900">{s.priceLabel}</td>
                            <td className="px-4 py-3 text-xs text-slate-600">{s.turnaround}</td>
                            <td className={`px-4 py-3 text-xs ${s.published ? 'text-emerald-700 font-semibold' : 'text-slate-500'}`}>
                              {s.published ? 'Published' : 'Draft'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button type="button" onClick={() => openEditService(s)} aria-label="Edit service" className="text-slate-500 hover:text-blue-600">
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button type="button" onClick={() => deleteService(s.id)} aria-label="Delete service" className="text-slate-400 hover:text-rose-600">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- PRODUCTS ---------------- */}
              {section === 'products' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full sm:w-72">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="Search products..."
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={openNewProduct}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Product
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Product</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3 text-right">Price</th>
                          <th className="px-4 py-3 text-right">Stock</th>
                          <th className="px-4 py-3">Visibility</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={safeExternalUrl(p.imageUrl || '/src/assets/images/skincare_studio_set_1798620114061.jpg')}
                                  alt={p.name}
                                  referrerPolicy="no-referrer"
                                  className="h-10 w-12 shrink-0 rounded-md border border-slate-200 object-cover"
                                />
                                <div>
                                  <p className="font-semibold text-slate-900">{p.name}</p>
                                  <p className="font-mono text-xs text-slate-400">{p.sku}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{p.category}</td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {formatPKR(p.pricePKR)}
                              {p.compareAtPKR > p.pricePKR && (
                                <span className="ml-1.5 text-slate-400 line-through">{formatPKR(p.compareAtPKR)}</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">{p.stock}</td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => toggleProductPublish(p)}
                                className={`text-xs font-semibold hover:underline ${p.published ? 'text-emerald-700' : 'text-slate-500'}`}
                              >
                                {p.published ? 'Published' : 'Hidden'}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button type="button" onClick={() => openEditProduct(p)} aria-label="Edit product" className="text-slate-500 hover:text-blue-600">
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button type="button" onClick={() => deleteProduct(p.id)} aria-label="Delete product" className="text-slate-400 hover:text-rose-600">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- CATEGORIES ---------------- */}
              {section === 'categories' && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form onSubmit={addCategory} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-4">
                    <h2 className="font-display text-base font-bold text-slate-900">Add Category</h2>
                    <input type="text" required placeholder="Category name *" value={catName} onChange={(e) => setCatName(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                    <select value={catType} onChange={(e) => setCatType(e.target.value as 'product' | 'service' | 'portfolio')} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
                      <option value="product">Product Category</option>
                      <option value="service">Service Category</option>
                      <option value="portfolio">Portfolio Category</option>
                    </select>
                    <button type="submit" className="h-9 w-full rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500">
                      Add Category
                    </button>
                  </form>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-8">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Slug</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {categories.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                            <td className="px-4 py-3 text-xs capitalize text-slate-600">{c.type}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.slug}</td>
                            <td className="px-4 py-3 text-right">
                              <button type="button" onClick={() => deleteCategory(c.id)} aria-label="Delete category" className="text-slate-400 hover:text-rose-600">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- PORTFOLIO ---------------- */}
              {section === 'portfolio' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-600 tabular-nums">{portfolio.length} portfolio projects</p>
                    <button
                      type="button"
                      onClick={openNewPortfolio}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Portfolio Item
                    </button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {portfolio.map((item) => (
                      <div key={item.id} className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div>
                          <MediaFrame
                            src={item.imageUrl}
                            alt={item.title}
                            title={item.title}
                            subtitle={item.client}
                            accentTone={item.accentTone}
                            kind="portfolio"
                            className="h-36 w-full"
                          />
                          <div className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span>{item.category} · {item.completedYear}</span>
                              <div className="flex items-center gap-2">
                                <button type="button" onClick={() => openEditPortfolio(item)} aria-label="Edit" className="text-slate-500 hover:text-blue-600">
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => deletePortfolio(item.id)} aria-label="Delete" className="text-slate-400 hover:text-rose-600">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <h3 className="mt-2 font-display text-base font-bold text-slate-900">{item.title}</h3>
                            <p className="text-xs font-medium text-slate-500">{item.client}</p>
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">{item.summary}</p>
                          </div>
                        </div>
                        <p className="mx-4 mb-4 border-t border-slate-100 pt-3 font-mono text-xs font-semibold text-blue-700">
                          {item.metric}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------------- PROJECTS ---------------- */}
              {section === 'projects' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-600 tabular-nums">{projects.length} customer project(s)</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPrjForm((prev) => ({
                          ...prev,
                          customerId: prev.customerId || customers[0]?.id || '',
                        }));
                        setPrjModal(true);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Plus className="h-3.5 w-3.5" /> Create Project
                    </button>
                  </div>

                  <div className="space-y-4">
                    {projects.map((p) => (
                      <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="font-mono">{p.code}</span>
                              <span aria-hidden="true">·</span>
                              <span>{p.customerName} ({p.customerEmail})</span>
                              <span aria-hidden="true">·</span>
                              <span>Due {formatDate(p.deadline)}</span>
                            </div>
                            <h3 className="mt-1 font-display text-base font-bold text-slate-900">{p.title}</h3>
                            <p className="mt-1 max-w-3xl text-xs text-slate-600">{p.description}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {formatPKR(p.budgetPKR)}
                            </span>
                            <select
                              value={p.status}
                              onChange={(e) => updateProject(p.id, { status: e.target.value as ProjectStatus })}
                              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium"
                            >
                              {(['Pending', 'In Progress', 'Review', 'Completed', 'Cancelled'] as ProjectStatus[]).map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-4">
                          <label className="text-xs font-medium text-slate-600 whitespace-nowrap">Progress:</label>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={p.progress}
                            onChange={(e) => updateProject(p.id, { progress: Number(e.target.value) })}
                            className="flex-1 accent-blue-600"
                          />
                          <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                            {p.progress}%
                          </span>
                        </div>

                        <div className="mt-4 border-t border-slate-100 pt-3">
                          <div className="space-y-1.5">
                            {p.notes.slice(-2).map((n) => (
                              <p key={n.id} className="text-xs text-slate-600">
                                <span className="font-semibold text-slate-800">{n.author}:</span> {n.text}
                              </p>
                            ))}
                          </div>
                          <div className="mt-2.5 flex gap-2">
                            <input
                              type="text"
                              value={prjNoteDrafts[p.id] || ''}
                              onChange={(e) => setPrjNoteDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                              placeholder="Post an update note (visible to customer)..."
                              className="h-8 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => addAdminProjectNote(p.id)}
                              className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-blue-600"
                            >
                              Add Note
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------------- ORDERS ---------------- */}
              {section === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/70 p-1 w-fit">
                    {['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderFilter(st)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          orderFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Order</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Items</th>
                          <th className="px-4 py-3 text-right">Total</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{o.orderNumber}</td>
                            <td className="px-4 py-3">
                              <p className="text-xs font-semibold text-slate-900">{o.customerName}</p>
                              <p className="text-xs text-slate-500">{o.customerPhone}</p>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-700">
                              {o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {formatPKR(o.totalPKR)}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={o.status}
                                onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                                className="h-8 rounded border border-slate-300 bg-white px-2 text-xs font-medium"
                              >
                                {(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]).map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- INQUIRIES ---------------- */}
              {section === 'inquiries' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/70 p-1 w-fit">
                    {['All', 'New', 'In Review', 'Replied', 'Closed'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setInquiryFilter(st)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          inquiryFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4">
                    {filteredInquiries.map((inq) => (
                      <div key={inq.id} className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-slate-900">{inq.name}</span>
                              <span>·</span>
                              <span>{inq.email}</span>
                              {inq.phone && (
                                <>
                                  <span>·</span>
                                  <span className="tabular-nums">{inq.phone}</span>
                                </>
                              )}
                              <span>·</span>
                              <span>{formatDate(inq.createdAt)}</span>
                            </div>
                            <h3 className="mt-1 font-display text-base font-bold text-slate-900">{inq.subject}</h3>
                            <p className="mt-1 text-sm text-slate-600">{inq.message}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={inq.status}
                              onChange={(e) => updateInquiry(inq.id, e.target.value as InquiryStatus)}
                              className="h-8 rounded border border-slate-300 bg-white px-2 text-xs font-medium"
                            >
                              {(['New', 'In Review', 'Replied', 'Closed'] as InquiryStatus[]).map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            <a
                              href={buildWhatsAppUrl(
                                inq.phone || settings.whatsappNumber,
                                `Hello ${inq.name}, replying from ${settings.brandName} regarding "${inq.subject}".`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Reply to ${inq.name} on WhatsApp`}
                              className="inline-flex h-8 items-center gap-1 rounded border border-emerald-600 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => deleteInquiry(inq.id)}
                              aria-label="Delete inquiry"
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {inq.reply && (
                          <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-slate-800">
                            <span className="font-semibold text-blue-700">Saved Reply: </span>
                            {inq.reply}
                          </div>
                        )}

                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[inq.id] || ''}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                            placeholder="Write reply to save & notify customer..."
                            className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => updateInquiry(inq.id, 'Replied', replyDrafts[inq.id] || '')}
                            className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
                          >
                            Send Reply
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------------- CMS & SETTINGS ---------------- */}
              {(section === 'cms' || section === 'settings') && (
                <AdminCmsPanel
                  token={token}
                  mode={section}
                  settings={settings}
                  pricingPlans={pricingPlans}
                  mediaAssets={mediaAssets}
                  testimonials={testimonials}
                  faqs={faqs}
                  currentUser={user}
                  onChanged={syncBoth}
                  onUserUpdated={onUserUpdated}
                  onFlash={flash}
                  onError={reportErr}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Product Modal */}
      {prodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={submitProduct} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editProdId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setProdModal(false)} aria-label="Close"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <input type="text" required placeholder="Product name *" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Category" value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="SKU (optional)" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input type="number" required min={1} placeholder="Price PKR *" value={prodForm.pricePKR} onChange={(e) => setProdForm({ ...prodForm, pricePKR: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="number" min={0} placeholder="Compare PKR" value={prodForm.compareAtPKR} onChange={(e) => setProdForm({ ...prodForm, compareAtPKR: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="number" min={0} placeholder="Stock" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <input type="text" placeholder="Image URL (optional)" value={prodForm.imageUrl} onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <textarea rows={3} placeholder="Description" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={prodForm.published} onChange={(e) => setProdForm({ ...prodForm, published: e.target.checked })} />
              Published on public storefront
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProdModal(false)} className="h-9 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500">Save Product</button>
            </div>
          </form>
        </div>
      )}

      {/* Service Modal */}
      {srvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={submitService} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">{editSrvId ? 'Edit Service' : 'Add Service'}</h2>
              <button type="button" onClick={() => setSrvModal(false)} aria-label="Close"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <input type="text" required placeholder="Service title *" value={srvForm.title} onChange={(e) => setSrvForm({ ...srvForm, title: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Category" value={srvForm.category} onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Turnaround (e.g., 2 weeks)" value={srvForm.turnaround} onChange={(e) => setSrvForm({ ...srvForm, turnaround: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" placeholder="Base Price PKR" value={srvForm.pricePKR} onChange={(e) => setSrvForm({ ...srvForm, pricePKR: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Display label (From PKR 55,000)" value={srvForm.priceLabel} onChange={(e) => setSrvForm({ ...srvForm, priceLabel: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <input type="text" placeholder="Deliverables (comma separated)" value={srvForm.deliverables} onChange={(e) => setSrvForm({ ...srvForm, deliverables: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <input type="text" placeholder="Image URL (paste from Media Library)" value={srvForm.imageUrl} onChange={(e) => setSrvForm({ ...srvForm, imageUrl: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <textarea required rows={3} placeholder="Description *" value={srvForm.description} onChange={(e) => setSrvForm({ ...srvForm, description: e.target.value })} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={srvForm.published} onChange={(e) => setSrvForm({ ...srvForm, published: e.target.checked })} />
              Published on public website
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSrvModal(false)} className="h-9 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500">Save Service</button>
            </div>
          </form>
        </div>
      )}

      {/* Portfolio Modal */}
      {pfModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={submitPortfolio} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">{editPfId ? 'Edit Portfolio Item' : 'Add Portfolio Item'}</h2>
              <button type="button" onClick={() => setPfModal(false)} aria-label="Close"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <input type="text" required placeholder="Project title *" value={pfForm.title} onChange={(e) => setPfForm({ ...pfForm, title: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required placeholder="Client name *" value={pfForm.client} onChange={(e) => setPfForm({ ...pfForm, client: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Category" value={pfForm.category} onChange={(e) => setPfForm({ ...pfForm, category: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Outcome metric" value={pfForm.metric} onChange={(e) => setPfForm({ ...pfForm, metric: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Year" value={pfForm.completedYear} onChange={(e) => setPfForm({ ...pfForm, completedYear: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <input type="text" placeholder="Image URL (optional)" value={pfForm.imageUrl} onChange={(e) => setPfForm({ ...pfForm, imageUrl: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <textarea rows={3} placeholder="Summary" value={pfForm.summary} onChange={(e) => setPfForm({ ...pfForm, summary: e.target.value })} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPfModal(false)} className="h-9 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500">Save Case Study</button>
            </div>
          </form>
        </div>
      )}

      {/* Project Modal */}
      {prjModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={createProject} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Create Customer Project</h2>
              <button type="button" onClick={() => setPrjModal(false)} aria-label="Close"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <input type="text" required placeholder="Project title *" value={prjForm.title} onChange={(e) => setPrjForm({ ...prjForm, title: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <select required value={prjForm.customerId} onChange={(e) => setPrjForm({ ...prjForm, customerId: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
              <option value="">Select customer...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
              ))}
            </select>
            <input type="text" placeholder="Service scope" value={prjForm.serviceTitle} onChange={(e) => setPrjForm({ ...prjForm, serviceTitle: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-3 gap-3">
              <input type="number" placeholder="Budget PKR" value={prjForm.budgetPKR} onChange={(e) => setPrjForm({ ...prjForm, budgetPKR: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="date" value={prjForm.deadline} onChange={(e) => setPrjForm({ ...prjForm, deadline: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <select value={prjForm.status} onChange={(e) => setPrjForm({ ...prjForm, status: e.target.value as ProjectStatus })} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs">
                {(['Pending', 'In Progress', 'Review', 'Completed', 'Cancelled'] as ProjectStatus[]).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <textarea rows={3} placeholder="Description" value={prjForm.description} onChange={(e) => setPrjForm({ ...prjForm, description: e.target.value })} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPrjModal(false)} className="h-9 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500">Create Project</button>
            </div>
          </form>
        </div>
      )}

      {/* User Modal (Super Admin) */}
      {usrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={createUser} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Add New User</h2>
              <button type="button" onClick={() => setUsrModal(false)} aria-label="Close"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <input type="text" required placeholder="Full name *" value={usrForm.name} onChange={(e) => setUsrForm({ ...usrForm, name: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <input type="email" required placeholder="Email address *" value={usrForm.email} onChange={(e) => setUsrForm({ ...usrForm, email: e.target.value })} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Phone" value={usrForm.phone} onChange={(e) => setUsrForm({ ...usrForm, phone: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Company" value={usrForm.company} onChange={(e) => setUsrForm({ ...usrForm, company: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={usrForm.role} onChange={(e) => setUsrForm({ ...usrForm, role: e.target.value as UserRole })} className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm">
                <option value="customer">Customer</option>
                <option value="admin">Admin / Staff</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <input type="password" placeholder="Password (min 6)" value={usrForm.password} onChange={(e) => setUsrForm({ ...usrForm, password: e.target.value })} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setUsrModal(false)} className="h-9 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500">Create User</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
