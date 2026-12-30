import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  cleanNumber,
  cleanString,
  cleanUrl,
  hashPassword,
  isValidEmail,
  requireAuth,
  requireRoles,
  signToken,
  verifyPassword,
} from './server/auth.ts';
import type { AuthenticatedRequest } from './server/auth.ts';
import { generateId, getDb, logActivity, pushNotification, saveDb, stripPassword } from './server/db.ts';
import type { InquiryStatus, OrderStatus, ProjectStatus, UserRole } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const ALLOWED_PROJECT_STATUSES: ProjectStatus[] = ['Pending', 'In Progress', 'Review', 'Completed', 'Cancelled'];
const ALLOWED_ORDER_STATUSES: OrderStatus[] = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const ALLOWED_INQUIRY_STATUSES: InquiryStatus[] = ['New', 'In Review', 'Replied', 'Closed'];
const ALLOWED_ROLES: UserRole[] = ['super_admin', 'admin', 'customer'];

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'liaqat-digital-agency' });
});

app.get('/api/public', (_req, res) => {
  const db = getDb();
  const publishedServices = db.services.filter((s) => s.published);
  const publishedProducts = db.products.filter((p) => p.published);
  const activeClients = db.users.filter((u) => u.role === 'customer' && u.active).length;
  const completedProjects = db.projects.filter((p) => p.status === 'Completed').length;

  res.json({
    settings: db.settings,
    categories: db.categories,
    services: publishedServices,
    products: publishedProducts,
    portfolio: db.portfolio,
    pricingPlans: [...db.pricingPlans].sort((a, b) => a.order - b.order),
    testimonials: db.testimonials,
    faqs: [...db.faqs].sort((a, b) => a.order - b.order),
    summary: {
      activeClients,
      completedProjects,
      totalServices: publishedServices.length,
      totalProducts: publishedProducts.length,
    },
  });
});

app.post('/api/inquiries', (req, res) => {
  const name = cleanString(req.body?.name, 120);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const phone = cleanString(req.body?.phone, 40);
  const company = cleanString(req.body?.company, 120);
  const subject = cleanString(req.body?.subject, 160);
  const message = cleanString(req.body?.message, 2000);
  const serviceContext = cleanString(req.body?.serviceContext, 160);

  if (!name || !email || !isValidEmail(email) || !message) {
    res.status(400).json({ error: 'Please provide your name, a valid email address, and your message.' });
    return;
  }

  const db = getDb();
  const inquiry = {
    id: generateId('inq'),
    name,
    email,
    phone,
    company,
    subject: subject || 'General Agency Inquiry',
    message,
    serviceContext,
    status: 'New' as InquiryStatus,
    reply: '',
    repliedAt: '',
    createdAt: new Date().toISOString(),
  };

  db.inquiries.unshift(inquiry);
  saveDb();

  // Notify admins
  for (const admin of db.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
    pushNotification(
      admin.id,
      'New Customer Inquiry',
      `${name}${company ? ` (${company})` : ''} sent an inquiry: ${inquiry.subject}`,
      'inquiry'
    );
  }
  logActivity(name, 'Submitted inquiry', inquiry.subject);

  res.status(201).json({ inquiry, message: 'Inquiry submitted successfully. Our team will contact you shortly.' });
});

app.post('/api/orders/public', (req, res) => {
  const customerName = cleanString(req.body?.customerName, 120);
  const customerEmail = cleanString(req.body?.customerEmail, 160).toLowerCase();
  const customerPhone = cleanString(req.body?.customerPhone, 40);
  const shippingAddress = cleanString(req.body?.shippingAddress, 300);
  const paymentMethod = cleanString(req.body?.paymentMethod, 60) || 'Cash on Delivery';
  const notes = cleanString(req.body?.notes, 500);
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!customerName || !customerEmail || !isValidEmail(customerEmail) || !customerPhone) {
    res.status(400).json({ error: 'Please enter your name, valid email address, and phone number.' });
    return;
  }
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Please select at least one product to order.' });
    return;
  }

  const db = getDb();
  const items = [];
  let totalPKR = 0;

  for (const entry of rawItems) {
    const productId = cleanString(entry?.productId, 80);
    const qty = Math.floor(cleanNumber(entry?.quantity, 1, 100));
    const product = db.products.find((p) => p.id === productId && p.published);
    if (!product) continue;
    items.push({
      productId: product.id,
      name: product.name,
      quantity: qty,
      unitPricePKR: product.pricePKR,
    });
    totalPKR += product.pricePKR * qty;
  }

  if (items.length === 0) {
    res.status(400).json({ error: 'Selected products are currently unavailable.' });
    return;
  }

  const matchedUser = db.users.find((u) => u.email.toLowerCase() === customerEmail);
  const orderNumber = `LDA-${5011 + db.orders.length}`;
  const now = new Date().toISOString();

  const order = {
    id: generateId('ord'),
    orderNumber,
    customerId: matchedUser ? matchedUser.id : 'guest',
    customerName,
    customerEmail,
    customerPhone,
    items,
    totalPKR,
    status: 'Pending' as OrderStatus,
    paymentMethod,
    shippingAddress: shippingAddress || 'Confirmed via WhatsApp',
    notes,
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(order);
  saveDb();

  for (const admin of db.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
    pushNotification(
      admin.id,
      `New Order (${orderNumber})`,
      `${customerName} placed an order totaling PKR ${totalPKR.toLocaleString('en-PK')}.`,
      'order'
    );
  }
  if (matchedUser) {
    pushNotification(
      matchedUser.id,
      `Order ${orderNumber} Confirmed`,
      `We received your order of PKR ${totalPKR.toLocaleString('en-PK')}. Our team will confirm dispatch shortly.`,
      'order'
    );
  }
  logActivity(customerName, 'Placed order', `${orderNumber} · PKR ${totalPKR.toLocaleString('en-PK')}`);

  res.status(201).json({ order });
});

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

app.post('/api/auth/register', (req, res) => {
  const name = cleanString(req.body?.name, 120);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const phone = cleanString(req.body?.phone, 40);
  const company = cleanString(req.body?.company, 120);

  if (!name || !email || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide your full name and a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }

  const db = getDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in instead.' });
    return;
  }

  const palette = ['#2563EB', '#0284C7', '#0F766E', '#1E40AF', '#334155'];
  const newUser = {
    id: generateId('usr'),
    name,
    email,
    phone,
    company,
    role: 'customer' as UserRole,
    active: true,
    avatarColor: palette[db.users.length % palette.length],
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };

  db.users.push(newUser);
  saveDb();

  pushNotification(
    newUser.id,
    'Welcome to Liaqat Digital Agency',
    'Your customer account is ready. Track projects, review orders, or request new services anytime.',
    'system'
  );
  for (const admin of db.users.filter((u) => u.role === 'super_admin')) {
    pushNotification(admin.id, 'New Customer Registered', `${name} (${email}) joined the portal.`, 'system');
  }
  logActivity(name, 'Registered account', email);

  const token = signToken(newUser);
  res.status(201).json({ token, user: stripPassword(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Please enter both email and password.' });
    return;
  }

  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (!user.active) {
    res.status(403).json({ error: 'This account is currently deactivated. Contact support for assistance.' });
    return;
  }

  const token = signToken(user);
  res.json({ token, user: stripPassword(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user!.sub);
  if (!user || !user.active) {
    res.status(401).json({ error: 'Account unavailable.' });
    return;
  }
  res.json({ user: stripPassword(user) });
});

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user!.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const name = cleanString(req.body?.name, 120);
  const phone = cleanString(req.body?.phone, 40);
  const company = cleanString(req.body?.company, 120);
  if (!name) {
    res.status(400).json({ error: 'Name is required.' });
    return;
  }
  user.name = name;
  user.phone = phone;
  user.company = company;
  saveDb();
  res.json({ user: stripPassword(user) });
});

app.put('/api/profile/password', requireAuth, (req: AuthenticatedRequest, res) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user!.sub);
  if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  user.passwordHash = hashPassword(newPassword);
  saveDb();
  res.json({ message: 'Password updated successfully.' });
});

// ---------------------------------------------------------------------------
// Notifications (user-scoped)
// ---------------------------------------------------------------------------

app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const items = db.notifications.filter((n) => n.userId === req.user!.sub);
  res.json({ notifications: items });
});

app.post('/api/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const item = db.notifications.find((n) => n.id === req.params.id && n.userId === req.user!.sub);
  if (!item) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  item.read = true;
  saveDb();
  res.json({ notification: item });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  for (const item of db.notifications) {
    if (item.userId === req.user!.sub) {
      item.read = true;
    }
  }
  saveDb();
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Customer Portal Routes (Strictly scoped to logged-in user)
// ---------------------------------------------------------------------------

app.get('/api/customer/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user!.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const emailLower = user.email.toLowerCase();
  const projects = db.projects.filter((p) => p.customerId === user.id || p.customerEmail.toLowerCase() === emailLower);
  const orders = db.orders.filter((o) => o.customerId === user.id || o.customerEmail.toLowerCase() === emailLower);
  const inquiries = db.inquiries.filter((i) => i.email.toLowerCase() === emailLower);
  const notifications = db.notifications.filter((n) => n.userId === user.id);

  res.json({
    user: stripPassword(user),
    kpis: {
      activeProjects: projects.filter((p) => ['Pending', 'In Progress', 'Review'].includes(p.status)).length,
      completedProjects: projects.filter((p) => p.status === 'Completed').length,
      pendingOrders: orders.filter((o) => ['Pending', 'Processing'].includes(o.status)).length,
      recentInquiries: inquiries.length,
    },
    projects,
    orders,
    inquiries,
    notifications,
    services: db.services.filter((s) => s.published),
    products: db.products.filter((p) => p.published),
    settings: {
      contactPhone: db.settings.contactPhone,
      whatsappNumber: db.settings.whatsappNumber,
      contactEmail: db.settings.contactEmail,
    },
  });
});

app.post('/api/customer/projects/:id/notes', requireAuth, (req: AuthenticatedRequest, res) => {
  const text = cleanString(req.body?.text, 1000);
  if (!text) {
    res.status(400).json({ error: 'Note text is required.' });
    return;
  }
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const isOwner = project.customerId === req.user!.sub || project.customerEmail.toLowerCase() === req.user!.email.toLowerCase();
  if (!isOwner && req.user!.role === 'customer') {
    res.status(403).json({ error: 'You cannot add notes to this project.' });
    return;
  }
  project.notes.push({
    id: generateId('note'),
    author: req.user!.name,
    role: req.user!.role,
    text,
    createdAt: new Date().toISOString(),
  });
  project.updatedAt = new Date().toISOString();
  saveDb();

  if (req.user!.role === 'customer') {
    for (const admin of db.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
      pushNotification(admin.id, `Client Note on ${project.code}`, `${req.user!.name} commented on ${project.title}.`, 'project');
    }
  }
  logActivity(req.user!.name, 'Added project note', project.title);
  res.status(201).json({ project });
});

app.post('/api/customer/service-request', requireAuth, (req: AuthenticatedRequest, res) => {
  const serviceId = cleanString(req.body?.serviceId, 80);
  const title = cleanString(req.body?.title, 160);
  const description = cleanString(req.body?.description, 1500);
  const deadline = cleanString(req.body?.deadline, 40) || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  if (!description) {
    res.status(400).json({ error: 'Please share brief project details.' });
    return;
  }

  const db = getDb();
  const user = db.users.find((u) => u.id === req.user!.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const service = db.services.find((s) => s.id === serviceId);
  const now = new Date().toISOString();
  const code = `PRJ-2026-${String(db.projects.length + 1).padStart(2, '0')}`;

  const project = {
    id: generateId('prj'),
    code,
    title: title || (service ? `${service.title} for ${user.company || user.name}` : 'New Service Request'),
    customerId: user.id,
    customerName: user.name,
    customerEmail: user.email,
    serviceTitle: service ? service.title : 'Custom Digital Service',
    description,
    status: 'Pending' as ProjectStatus,
    progress: 5,
    budgetPKR: service ? service.pricePKR : 50000,
    deadline,
    notes: [
      { id: generateId('note'), author: user.name, role: 'customer' as UserRole, text: 'Submitted service request from Customer Dashboard.', createdAt: now },
    ],
    createdAt: now,
    updatedAt: now,
  };

  db.projects.unshift(project);
  saveDb();

  for (const admin of db.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
    pushNotification(admin.id, `New Service Request (${code})`, `${user.name} requested ${project.serviceTitle}.`, 'project');
  }
  logActivity(user.name, 'Requested service', project.title);
  res.status(201).json({ project });
});

// ---------------------------------------------------------------------------
// Admin / Super Admin Guard
// ---------------------------------------------------------------------------

const adminGuard = [requireAuth, requireRoles(['super_admin', 'admin'])];
const superAdminGuard = [requireAuth, requireRoles(['super_admin'])];

app.get('/api/admin/overview', ...adminGuard, (_req, res) => {
  const db = getDb();
  const orderRevenue = db.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalPKR, 0);
  const projectRevenue = db.projects
    .filter((p) => p.status !== 'Cancelled')
    .reduce((sum, p) => sum + p.budgetPKR, 0);

  const revenueSeries = [
    { month: 'Jul', revenue: 185000, orders: 14, projects: 3 },
    { month: 'Aug', revenue: 242000, orders: 19, projects: 4 },
    { month: 'Sep', revenue: 298000, orders: 22, projects: 5 },
    { month: 'Oct', revenue: 356000, orders: 28, projects: 6 },
    { month: 'Nov', revenue: 412000, orders: 31, projects: 7 },
    { month: 'Dec', revenue: Math.max(468000, orderRevenue + Math.round(projectRevenue * 0.55)), orders: db.orders.length + 24, projects: db.projects.length },
  ];

  const orderStatusBreakdown = ALLOWED_ORDER_STATUSES.map((status) => ({
    name: status,
    value: db.orders.filter((o) => o.status === status).length,
  })).filter((entry) => entry.value > 0);

  const projectStatusBreakdown = ALLOWED_PROJECT_STATUSES.map((status) => ({
    name: status,
    value: db.projects.filter((p) => p.status === status).length,
  })).filter((entry) => entry.value > 0);

  res.json({
    kpis: {
      totalRevenuePKR: orderRevenue + projectRevenue,
      totalCustomers: db.users.filter((u) => u.role === 'customer').length,
      activeProjects: db.projects.filter((p) => ['Pending', 'In Progress', 'Review'].includes(p.status)).length,
      completedProjects: db.projects.filter((p) => p.status === 'Completed').length,
      pendingOrders: db.orders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length,
      newInquiries: db.inquiries.filter((i) => i.status === 'New').length,
      totalProducts: db.products.length,
      totalServices: db.services.length,
    },
    revenueSeries,
    orderStatusBreakdown,
    projectStatusBreakdown,
    recentOrders: db.orders.slice(0, 6),
    recentActivities: db.activities.slice(0, 10),
  });
});

// --- Users ---
app.get('/api/admin/users', ...adminGuard, (_req, res) => {
  const db = getDb();
  res.json({ users: db.users.map(stripPassword) });
});

app.post('/api/admin/users', ...superAdminGuard, (req: AuthenticatedRequest, res) => {
  const name = cleanString(req.body?.name, 120);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const phone = cleanString(req.body?.phone, 40);
  const company = cleanString(req.body?.company, 120);
  const role: UserRole = ALLOWED_ROLES.includes(req.body?.role) ? req.body.role : 'customer';
  const password = typeof req.body?.password === 'string' && req.body.password.length >= 6 ? req.body.password : 'TempPass@2026';

  if (!name || !email || !isValidEmail(email)) {
    res.status(400).json({ error: 'Valid name and email are required.' });
    return;
  }
  const db = getDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'Email already registered.' });
    return;
  }

  const user = {
    id: generateId('usr'),
    name,
    email,
    phone,
    company,
    role,
    active: true,
    avatarColor: role === 'super_admin' ? '#2563EB' : role === 'admin' ? '#0F766E' : '#334155',
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  db.users.unshift(user);
  saveDb();
  logActivity(req.user!.name, 'Created user', `${name} (${role})`);
  res.status(201).json({ user: stripPassword(user) });
});

app.put('/api/admin/users/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const isSuper = req.user!.role === 'super_admin';
  if (req.body?.role && req.body.role !== user.role && !isSuper) {
    res.status(403).json({ error: 'Only Super Admin can change user roles.' });
    return;
  }

  if (typeof req.body?.name === 'string' && req.body.name.trim()) user.name = cleanString(req.body.name, 120);
  if (typeof req.body?.phone === 'string') user.phone = cleanString(req.body.phone, 40);
  if (typeof req.body?.company === 'string') user.company = cleanString(req.body.company, 120);
  if (typeof req.body?.active === 'boolean' && user.id !== req.user!.sub) {
    user.active = req.body.active;
  }
  if (isSuper && ALLOWED_ROLES.includes(req.body?.role) && user.id !== req.user!.sub) {
    user.role = req.body.role;
  }
  saveDb();
  logActivity(req.user!.name, 'Updated user', user.email);
  res.json({ user: stripPassword(user) });
});

app.delete('/api/admin/users/:id', ...superAdminGuard, (req: AuthenticatedRequest, res) => {
  if (req.params.id === req.user!.sub) {
    res.status(400).json({ error: 'You cannot delete your own active account.' });
    return;
  }
  const db = getDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const [removed] = db.users.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted user', removed.email);
  res.json({ deletedId: removed.id });
});

// --- Categories ---
app.get('/api/admin/categories', ...adminGuard, (_req, res) => {
  res.json({ categories: getDb().categories });
});

app.post('/api/admin/categories', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const name = cleanString(req.body?.name, 80);
  const type = req.body?.type === 'service' || req.body?.type === 'portfolio' ? req.body.type : 'product';
  const description = cleanString(req.body?.description, 240);
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const db = getDb();
  const category = { id: generateId('cat'), name, slug, type, description };
  db.categories.push(category);
  saveDb();
  logActivity(req.user!.name, 'Added category', `${name} (${type})`);
  res.status(201).json({ category });
});

app.delete('/api/admin/categories/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const [removed] = db.categories.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted category', removed.name);
  res.json({ deletedId: removed.id });
});

// --- Services ---
app.get('/api/admin/services', ...adminGuard, (_req, res) => {
  res.json({ services: getDb().services });
});

app.post('/api/admin/services', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const title = cleanString(req.body?.title, 160);
  const category = cleanString(req.body?.category, 80) || 'Web Development';
  const description = cleanString(req.body?.description, 1000);
  const pricePKR = cleanNumber(req.body?.pricePKR, 0);
  const priceLabel = cleanString(req.body?.priceLabel, 60) || `From PKR ${pricePKR.toLocaleString('en-PK')}`;
  const turnaround = cleanString(req.body?.turnaround, 60) || '2 weeks';
  const imageUrl = cleanUrl(req.body?.imageUrl);
  const deliverables = Array.isArray(req.body?.deliverables)
    ? req.body.deliverables.map((d: unknown) => cleanString(d, 100)).filter(Boolean)
    : cleanString(req.body?.deliverables, 600).split(',').map((s) => s.trim()).filter(Boolean);

  if (!title || !description) {
    res.status(400).json({ error: 'Service title and description are required.' });
    return;
  }
  const db = getDb();
  const service = {
    id: generateId('srv'),
    title,
    category,
    description,
    deliverables,
    pricePKR,
    priceLabel,
    turnaround,
    imageUrl,
    published: req.body?.published !== false,
    featured: Boolean(req.body?.featured),
    createdAt: new Date().toISOString(),
  };
  db.services.unshift(service);
  saveDb();
  logActivity(req.user!.name, 'Created service', service.title);
  res.status(201).json({ service });
});

app.put('/api/admin/services/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const service = db.services.find((s) => s.id === req.params.id);
  if (!service) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }
  if (typeof req.body?.title === 'string' && req.body.title.trim()) service.title = cleanString(req.body.title, 160);
  if (typeof req.body?.category === 'string') service.category = cleanString(req.body.category, 80);
  if (typeof req.body?.description === 'string') service.description = cleanString(req.body.description, 1000);
  if (req.body?.pricePKR !== undefined) service.pricePKR = cleanNumber(req.body.pricePKR, 0);
  if (typeof req.body?.priceLabel === 'string') service.priceLabel = cleanString(req.body.priceLabel, 60);
  if (typeof req.body?.turnaround === 'string') service.turnaround = cleanString(req.body.turnaround, 60);
  if (typeof req.body?.imageUrl === 'string') service.imageUrl = cleanUrl(req.body.imageUrl);
  if (typeof req.body?.published === 'boolean') service.published = req.body.published;
  if (typeof req.body?.featured === 'boolean') service.featured = req.body.featured;
  if (req.body?.deliverables !== undefined) {
    service.deliverables = Array.isArray(req.body.deliverables)
      ? req.body.deliverables.map((d: unknown) => cleanString(d, 100)).filter(Boolean)
      : cleanString(req.body.deliverables, 600).split(',').map((s) => s.trim()).filter(Boolean);
  }
  saveDb();
  logActivity(req.user!.name, 'Updated service', service.title);
  res.json({ service });
});

app.delete('/api/admin/services/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.services.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }
  const [removed] = db.services.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted service', removed.title);
  res.json({ deletedId: removed.id });
});

// --- Products ---
app.get('/api/admin/products', ...adminGuard, (_req, res) => {
  res.json({ products: getDb().products });
});

app.post('/api/admin/products', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const name = cleanString(req.body?.name, 160);
  const category = cleanString(req.body?.category, 80) || 'Skincare';
  const description = cleanString(req.body?.description, 1000);
  const pricePKR = cleanNumber(req.body?.pricePKR, 0);
  const compareAtPKR = cleanNumber(req.body?.compareAtPKR, 0);
  const stock = Math.floor(cleanNumber(req.body?.stock, 0, 100000));
  const sku = cleanString(req.body?.sku, 60) || `LDA-${Math.floor(1000 + Math.random() * 9000)}`;
  const imageUrl = cleanUrl(req.body?.imageUrl);
  const accentTone = cleanString(req.body?.accentTone, 20) || '#1E3A8A';

  if (!name || pricePKR <= 0) {
    res.status(400).json({ error: 'Product name and valid price are required.' });
    return;
  }
  const db = getDb();
  const product = {
    id: generateId('prd'),
    name,
    category,
    description: description || `${name} available directly through Liaqat Digital Agency.`,
    pricePKR,
    compareAtPKR: compareAtPKR >= pricePKR ? compareAtPKR : 0,
    stock,
    sku,
    imageUrl,
    accentTone,
    published: req.body?.published !== false,
    featured: Boolean(req.body?.featured),
    createdAt: new Date().toISOString(),
  };
  db.products.unshift(product);
  saveDb();
  logActivity(req.user!.name, 'Added product', `${product.name} (PKR ${product.pricePKR})`);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (typeof req.body?.name === 'string' && req.body.name.trim()) product.name = cleanString(req.body.name, 160);
  if (typeof req.body?.category === 'string') product.category = cleanString(req.body.category, 80);
  if (typeof req.body?.description === 'string') product.description = cleanString(req.body.description, 1000);
  if (req.body?.pricePKR !== undefined) product.pricePKR = cleanNumber(req.body.pricePKR, 0);
  if (req.body?.compareAtPKR !== undefined) product.compareAtPKR = cleanNumber(req.body.compareAtPKR, 0);
  if (req.body?.stock !== undefined) product.stock = Math.floor(cleanNumber(req.body.stock, 0, 100000));
  if (typeof req.body?.sku === 'string') product.sku = cleanString(req.body.sku, 60);
  if (typeof req.body?.imageUrl === 'string') product.imageUrl = cleanUrl(req.body.imageUrl);
  if (typeof req.body?.accentTone === 'string') product.accentTone = cleanString(req.body.accentTone, 20);
  if (typeof req.body?.published === 'boolean') product.published = req.body.published;
  if (typeof req.body?.featured === 'boolean') product.featured = req.body.featured;
  saveDb();
  logActivity(req.user!.name, 'Updated product', product.name);
  res.json({ product });
});

app.delete('/api/admin/products/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const [removed] = db.products.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted product', removed.name);
  res.json({ deletedId: removed.id });
});

// --- Portfolio ---
app.get('/api/admin/portfolio', ...adminGuard, (_req, res) => {
  res.json({ portfolio: getDb().portfolio });
});

app.post('/api/admin/portfolio', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const title = cleanString(req.body?.title, 160);
  const client = cleanString(req.body?.client, 120);
  const category = cleanString(req.body?.category, 80) || 'Web Platforms';
  const summary = cleanString(req.body?.summary, 1000);
  const metric = cleanString(req.body?.metric, 120);
  const completedYear = cleanString(req.body?.completedYear, 10) || '2026';
  const imageUrl = cleanUrl(req.body?.imageUrl);
  const liveUrl = cleanUrl(req.body?.liveUrl);
  const accentTone = cleanString(req.body?.accentTone, 20) || '#0F172A';

  if (!title || !client) {
    res.status(400).json({ error: 'Title and client name are required.' });
    return;
  }
  const db = getDb();
  const item = {
    id: generateId('pf'),
    title,
    client,
    category,
    summary,
    metric: metric || 'Live Production Launch',
    completedYear,
    imageUrl,
    liveUrl,
    featured: Boolean(req.body?.featured),
    accentTone,
  };
  db.portfolio.unshift(item);
  saveDb();
  logActivity(req.user!.name, 'Added portfolio item', title);
  res.status(201).json({ item });
});

app.put('/api/admin/portfolio/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const item = db.portfolio.find((p) => p.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Portfolio item not found.' });
    return;
  }
  if (typeof req.body?.title === 'string' && req.body.title.trim()) item.title = cleanString(req.body.title, 160);
  if (typeof req.body?.client === 'string') item.client = cleanString(req.body.client, 120);
  if (typeof req.body?.category === 'string') item.category = cleanString(req.body.category, 80);
  if (typeof req.body?.summary === 'string') item.summary = cleanString(req.body.summary, 1000);
  if (typeof req.body?.metric === 'string') item.metric = cleanString(req.body.metric, 120);
  if (typeof req.body?.completedYear === 'string') item.completedYear = cleanString(req.body.completedYear, 10);
  if (typeof req.body?.imageUrl === 'string') item.imageUrl = cleanUrl(req.body.imageUrl);
  if (typeof req.body?.liveUrl === 'string') item.liveUrl = cleanUrl(req.body.liveUrl);
  if (typeof req.body?.featured === 'boolean') item.featured = req.body.featured;
  if (typeof req.body?.accentTone === 'string') item.accentTone = cleanString(req.body.accentTone, 20);
  saveDb();
  logActivity(req.user!.name, 'Updated portfolio item', item.title);
  res.json({ item });
});

app.delete('/api/admin/portfolio/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.portfolio.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Portfolio item not found.' });
    return;
  }
  const [removed] = db.portfolio.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted portfolio item', removed.title);
  res.json({ deletedId: removed.id });
});

// --- Projects ---
app.get('/api/admin/projects', ...adminGuard, (_req, res) => {
  res.json({ projects: getDb().projects });
});

app.post('/api/admin/projects', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const title = cleanString(req.body?.title, 160);
  const customerId = cleanString(req.body?.customerId, 80);
  const serviceTitle = cleanString(req.body?.serviceTitle, 160) || 'Custom Digital Project';
  const description = cleanString(req.body?.description, 1500);
  const budgetPKR = cleanNumber(req.body?.budgetPKR, 0);
  const deadline = cleanString(req.body?.deadline, 40) || '2027-02-01';
  const status: ProjectStatus = ALLOWED_PROJECT_STATUSES.includes(req.body?.status) ? req.body.status : 'Pending';
  const progress = Math.round(cleanNumber(req.body?.progress, 0, 100));

  if (!title || !customerId) {
    res.status(400).json({ error: 'Project title and assigned customer are required.' });
    return;
  }
  const db = getDb();
  const customer = db.users.find((u) => u.id === customerId);
  if (!customer) {
    res.status(404).json({ error: 'Assigned customer not found.' });
    return;
  }
  const now = new Date().toISOString();
  const code = `PRJ-2026-${String(db.projects.length + 1).padStart(2, '0')}`;

  const project = {
    id: generateId('prj'),
    code,
    title,
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: customer.email,
    serviceTitle,
    description,
    status,
    progress,
    budgetPKR,
    deadline,
    notes: [
      { id: generateId('note'), author: req.user!.name, role: req.user!.role, text: 'Project created and assigned.', createdAt: now },
    ],
    createdAt: now,
    updatedAt: now,
  };
  db.projects.unshift(project);
  saveDb();

  pushNotification(customer.id, `New Project Assigned (${code})`, `${title} has been added to your dashboard.`, 'project');
  logActivity(req.user!.name, 'Created project', `${code} · ${title}`);
  res.status(201).json({ project });
});

app.put('/api/admin/projects/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const prevStatus = project.status;
  if (typeof req.body?.title === 'string' && req.body.title.trim()) project.title = cleanString(req.body.title, 160);
  if (typeof req.body?.description === 'string') project.description = cleanString(req.body.description, 1500);
  if (typeof req.body?.serviceTitle === 'string') project.serviceTitle = cleanString(req.body.serviceTitle, 160);
  if (typeof req.body?.deadline === 'string') project.deadline = cleanString(req.body.deadline, 40);
  if (req.body?.budgetPKR !== undefined) project.budgetPKR = cleanNumber(req.body.budgetPKR, 0);
  if (req.body?.progress !== undefined) project.progress = Math.round(cleanNumber(req.body.progress, 0, 100));
  if (ALLOWED_PROJECT_STATUSES.includes(req.body?.status)) {
    project.status = req.body.status;
    if (project.status === 'Completed' && req.body?.progress === undefined) {
      project.progress = 100;
    }
  }
  project.updatedAt = new Date().toISOString();
  saveDb();

  if (prevStatus !== project.status) {
    pushNotification(
      project.customerId,
      `Project ${project.code} → ${project.status}`,
      `${project.title} status updated to ${project.status} (${project.progress}%).`,
      'project'
    );
  }
  logActivity(req.user!.name, `Updated project (${project.status})`, project.title);
  res.json({ project });
});

app.post('/api/admin/projects/:id/notes', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const text = cleanString(req.body?.text, 1000);
  if (!text) {
    res.status(400).json({ error: 'Note text is required.' });
    return;
  }
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  project.notes.push({
    id: generateId('note'),
    author: req.user!.name,
    role: req.user!.role,
    text,
    createdAt: new Date().toISOString(),
  });
  project.updatedAt = new Date().toISOString();
  saveDb();
  pushNotification(project.customerId, `New Note on ${project.code}`, `${req.user!.name}: ${text.slice(0, 100)}`, 'project');
  logActivity(req.user!.name, 'Posted project note', project.title);
  res.status(201).json({ project });
});

app.delete('/api/admin/projects/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const [removed] = db.projects.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted project', removed.title);
  res.json({ deletedId: removed.id });
});

// --- Orders ---
app.get('/api/admin/orders', ...adminGuard, (_req, res) => {
  res.json({ orders: getDb().orders });
});

app.put('/api/admin/orders/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const prevStatus = order.status;
  if (ALLOWED_ORDER_STATUSES.includes(req.body?.status)) {
    order.status = req.body.status;
  }
  if (typeof req.body?.notes === 'string') order.notes = cleanString(req.body.notes, 500);
  if (typeof req.body?.shippingAddress === 'string') order.shippingAddress = cleanString(req.body.shippingAddress, 300);
  order.updatedAt = new Date().toISOString();
  saveDb();

  if (prevStatus !== order.status && order.customerId !== 'guest') {
    pushNotification(
      order.customerId,
      `Order ${order.orderNumber} → ${order.status}`,
      `Your order status has been updated to ${order.status}.`,
      'order'
    );
  }
  logActivity(req.user!.name, `Updated order (${order.status})`, order.orderNumber);
  res.json({ order });
});

app.delete('/api/admin/orders/:id', ...superAdminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const [removed] = db.orders.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted order', removed.orderNumber);
  res.json({ deletedId: removed.id });
});

// --- Inquiries ---
app.get('/api/admin/inquiries', ...adminGuard, (_req, res) => {
  res.json({ inquiries: getDb().inquiries });
});

app.put('/api/admin/inquiries/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const inquiry = db.inquiries.find((i) => i.id === req.params.id);
  if (!inquiry) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }
  if (ALLOWED_INQUIRY_STATUSES.includes(req.body?.status)) {
    inquiry.status = req.body.status;
  }
  if (typeof req.body?.reply === 'string') {
    inquiry.reply = cleanString(req.body.reply, 2000);
    if (inquiry.reply) {
      inquiry.repliedAt = new Date().toISOString();
      if (!req.body?.status) inquiry.status = 'Replied';
    }
  }
  saveDb();
  const customer = db.users.find((u) => u.email.toLowerCase() === inquiry.email.toLowerCase());
  if (customer && inquiry.reply) {
    pushNotification(customer.id, `Reply to: ${inquiry.subject}`, inquiry.reply.slice(0, 140), 'inquiry');
  }
  logActivity(req.user!.name, `Updated inquiry (${inquiry.status})`, inquiry.subject);
  res.json({ inquiry });
});

app.delete('/api/admin/inquiries/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.inquiries.findIndex((i) => i.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }
  const [removed] = db.inquiries.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted inquiry', removed.subject);
  res.json({ deletedId: removed.id });
});

// --- CMS & Settings ---
app.get('/api/admin/cms/settings', ...adminGuard, (_req, res) => {
  res.json({ settings: getDb().settings });
});

app.put('/api/admin/cms/settings', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const s = db.settings;
  const b = req.body || {};

  if (typeof b.brandName === 'string' && b.brandName.trim()) s.brandName = cleanString(b.brandName, 100);
  if (typeof b.brandTagline === 'string') s.brandTagline = cleanString(b.brandTagline, 160);
  if (typeof b.logoText === 'string' && b.logoText.trim()) s.logoText = cleanString(b.logoText, 40);
  if (typeof b.logoImageUrl === 'string') s.logoImageUrl = cleanUrl(b.logoImageUrl);
  if (typeof b.announcementBanner === 'string') s.announcementBanner = cleanString(b.announcementBanner, 280);
  if (typeof b.showAnnouncement === 'boolean') s.showAnnouncement = b.showAnnouncement;
  if (typeof b.heroHeadline === 'string' && b.heroHeadline.trim()) s.heroHeadline = cleanString(b.heroHeadline, 200);
  if (typeof b.heroSubtitle === 'string') s.heroSubtitle = cleanString(b.heroSubtitle, 600);
  if (typeof b.heroPrimaryCta === 'string' && b.heroPrimaryCta.trim()) s.heroPrimaryCta = cleanString(b.heroPrimaryCta, 40);
  if (typeof b.heroSecondaryCta === 'string' && b.heroSecondaryCta.trim()) s.heroSecondaryCta = cleanString(b.heroSecondaryCta, 40);
  if (typeof b.aboutHeading === 'string') s.aboutHeading = cleanString(b.aboutHeading, 200);
  if (typeof b.aboutBody === 'string') s.aboutBody = cleanString(b.aboutBody, 1200);
  if (typeof b.aboutMission === 'string') s.aboutMission = cleanString(b.aboutMission, 600);
  if (typeof b.contactPhone === 'string') s.contactPhone = cleanString(b.contactPhone, 40);
  if (typeof b.whatsappNumber === 'string') s.whatsappNumber = b.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20);
  if (typeof b.whatsappGroupUrl === 'string') s.whatsappGroupUrl = cleanUrl(b.whatsappGroupUrl);
  if (typeof b.contactEmail === 'string' && isValidEmail(b.contactEmail.trim())) s.contactEmail = b.contactEmail.trim().slice(0, 160);
  if (typeof b.address === 'string') s.address = cleanString(b.address, 260);
  if (typeof b.businessHours === 'string') s.businessHours = cleanString(b.businessHours, 120);
  if (typeof b.seoTitle === 'string') s.seoTitle = cleanString(b.seoTitle, 160);
  if (typeof b.seoDescription === 'string') s.seoDescription = cleanString(b.seoDescription, 320);

  const validSectionIds = ['about', 'services', 'products', 'portfolio', 'projects', 'pricing', 'testimonials', 'faq', 'contact'];
  if (Array.isArray(b.homepageSections) && b.homepageSections.length > 0) {
    s.homepageSections = b.homepageSections
      .filter((sec: { id?: unknown }) => typeof sec?.id === 'string' && validSectionIds.includes(sec.id))
      .map((sec: { id: string; label?: unknown; visible?: unknown }, idx: number) => ({
        id: sec.id as typeof s.homepageSections[number]['id'],
        label: cleanString(sec.label, 80) || sec.id,
        visible: sec.visible !== false,
        order: idx + 1,
      }));
  }

  if (Array.isArray(b.stats) && b.stats.length > 0 && b.stats.length <= 6) {
    s.stats = b.stats.map((item: { label?: unknown; value?: unknown; detail?: unknown }) => ({
      label: cleanString(item?.label, 60),
      value: cleanString(item?.value, 30),
      detail: cleanString(item?.detail, 80),
    }));
  }
  if (b.socialLinks && typeof b.socialLinks === 'object') {
    s.socialLinks = {
      facebook: cleanUrl(b.socialLinks.facebook),
      instagram: cleanUrl(b.socialLinks.instagram),
      linkedin: cleanUrl(b.socialLinks.linkedin),
      youtube: cleanUrl(b.socialLinks.youtube),
    };
  }
  if (b.notifications && typeof b.notifications === 'object') {
    s.notifications = {
      emailOnInquiry: Boolean(b.notifications.emailOnInquiry),
      emailOnOrder: Boolean(b.notifications.emailOnOrder),
      whatsappAlerts: Boolean(b.notifications.whatsappAlerts),
    };
  }

  saveDb();
  logActivity(req.user!.name, 'Updated website CMS settings', s.brandName);
  res.json({ settings: s });
});

app.get('/api/admin/cms/testimonials', ...adminGuard, (_req, res) => {
  res.json({ testimonials: getDb().testimonials });
});

app.post('/api/admin/cms/testimonials', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const name = cleanString(req.body?.name, 100);
  const role = cleanString(req.body?.role, 80);
  const company = cleanString(req.body?.company, 100);
  const quote = cleanString(req.body?.quote, 800);
  const outcome = cleanString(req.body?.outcome, 120);
  if (!name || !quote) {
    res.status(400).json({ error: 'Name and quote are required.' });
    return;
  }
  const db = getDb();
  const testimonial = { id: generateId('tst'), name, role, company, quote, outcome };
  db.testimonials.unshift(testimonial);
  saveDb();
  logActivity(req.user!.name, 'Added testimonial', name);
  res.status(201).json({ testimonial });
});

app.delete('/api/admin/cms/testimonials/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.testimonials.findIndex((t) => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Testimonial not found.' });
    return;
  }
  const [removed] = db.testimonials.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted testimonial', removed.name);
  res.json({ deletedId: removed.id });
});

app.get('/api/admin/cms/faqs', ...adminGuard, (_req, res) => {
  res.json({ faqs: [...getDb().faqs].sort((a, b) => a.order - b.order) });
});

app.post('/api/admin/cms/faqs', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const question = cleanString(req.body?.question, 300);
  const answer = cleanString(req.body?.answer, 1200);
  if (!question || !answer) {
    res.status(400).json({ error: 'Question and answer are required.' });
    return;
  }
  const db = getDb();
  const faq = {
    id: generateId('faq'),
    question,
    answer,
    order: db.faqs.length + 1,
  };
  db.faqs.push(faq);
  saveDb();
  logActivity(req.user!.name, 'Added FAQ', question.slice(0, 60));
  res.status(201).json({ faq });
});

app.put('/api/admin/cms/faqs/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const faq = db.faqs.find((f) => f.id === req.params.id);
  if (!faq) {
    res.status(404).json({ error: 'FAQ not found.' });
    return;
  }
  if (typeof req.body?.question === 'string' && req.body.question.trim()) faq.question = cleanString(req.body.question, 300);
  if (typeof req.body?.answer === 'string' && req.body.answer.trim()) faq.answer = cleanString(req.body.answer, 1200);
  saveDb();
  logActivity(req.user!.name, 'Updated FAQ', faq.question.slice(0, 60));
  res.json({ faq });
});

app.delete('/api/admin/cms/faqs/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.faqs.findIndex((f) => f.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'FAQ not found.' });
    return;
  }
  const [removed] = db.faqs.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted FAQ', removed.question.slice(0, 60));
  res.json({ deletedId: removed.id });
});

// --- Pricing Plans & Special Offers ---
app.get('/api/admin/cms/pricing', ...adminGuard, (_req, res) => {
  res.json({ pricingPlans: [...getDb().pricingPlans].sort((a, b) => a.order - b.order) });
});

app.post('/api/admin/cms/pricing', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const name = cleanString(req.body?.name, 100);
  const audience = cleanString(req.body?.audience, 140);
  const priceLabel = cleanString(req.body?.priceLabel, 60);
  const cadence = cleanString(req.body?.cadence, 80);
  const offerBadge = cleanString(req.body?.offerBadge, 60);
  const highlights = Array.isArray(req.body?.highlights)
    ? req.body.highlights.map((h: unknown) => cleanString(h, 160)).filter(Boolean)
    : cleanString(req.body?.highlights, 1000).split('\n').map((s) => s.trim()).filter(Boolean);
  if (!name || !priceLabel) {
    res.status(400).json({ error: 'Plan name and price are required.' });
    return;
  }
  const db = getDb();
  const plan = {
    id: generateId('pln'),
    name,
    audience,
    priceLabel,
    cadence: cadence || 'One-time setup',
    offerBadge,
    highlights,
    featured: Boolean(req.body?.featured),
    order: db.pricingPlans.length + 1,
  };
  db.pricingPlans.push(plan);
  saveDb();
  logActivity(req.user!.name, 'Created pricing plan', name);
  res.status(201).json({ plan });
});

app.put('/api/admin/cms/pricing/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const plan = db.pricingPlans.find((p) => p.id === req.params.id);
  if (!plan) {
    res.status(404).json({ error: 'Pricing plan not found.' });
    return;
  }
  if (typeof req.body?.name === 'string' && req.body.name.trim()) plan.name = cleanString(req.body.name, 100);
  if (typeof req.body?.audience === 'string') plan.audience = cleanString(req.body.audience, 140);
  if (typeof req.body?.priceLabel === 'string') plan.priceLabel = cleanString(req.body.priceLabel, 60);
  if (typeof req.body?.cadence === 'string') plan.cadence = cleanString(req.body.cadence, 80);
  if (typeof req.body?.offerBadge === 'string') plan.offerBadge = cleanString(req.body.offerBadge, 60);
  if (typeof req.body?.featured === 'boolean') plan.featured = req.body.featured;
  if (req.body?.highlights !== undefined) {
    plan.highlights = Array.isArray(req.body.highlights)
      ? req.body.highlights.map((h: unknown) => cleanString(h, 160)).filter(Boolean)
      : cleanString(req.body.highlights, 1000).split('\n').map((s) => s.trim()).filter(Boolean);
  }
  saveDb();
  logActivity(req.user!.name, 'Updated pricing plan', plan.name);
  res.json({ plan });
});

app.delete('/api/admin/cms/pricing/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.pricingPlans.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Pricing plan not found.' });
    return;
  }
  const [removed] = db.pricingPlans.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted pricing plan', removed.name);
  res.json({ deletedId: removed.id });
});

// --- Media Library ---
app.get('/api/admin/cms/media', ...adminGuard, (_req, res) => {
  res.json({ mediaAssets: getDb().mediaAssets });
});

app.post('/api/admin/cms/media', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const title = cleanString(req.body?.title, 120);
  const url = cleanUrl(req.body?.url);
  const category = cleanString(req.body?.category, 60) || 'General';
  if (!title || !url) {
    res.status(400).json({ error: 'Title and a valid http/https or relative image URL are required.' });
    return;
  }
  const db = getDb();
  const asset = {
    id: generateId('med'),
    title,
    url,
    category,
    source: 'Custom URL' as const,
    createdAt: new Date().toISOString(),
  };
  db.mediaAssets.unshift(asset);
  saveDb();
  logActivity(req.user!.name, 'Added media asset', title);
  res.status(201).json({ asset });
});

app.delete('/api/admin/cms/media/:id', ...adminGuard, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.mediaAssets.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Media asset not found.' });
    return;
  }
  const [removed] = db.mediaAssets.splice(idx, 1);
  saveDb();
  logActivity(req.user!.name, 'Deleted media asset', removed.title);
  res.json({ deletedId: removed.id });
});

// 404 for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------------------------------------------------------------------------
// Frontend Hosting (Vite dev middleware or static dist/)
// ---------------------------------------------------------------------------

async function startServer() {
  getDb(); // Ensure seeded DB file exists on boot

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Liaqat Digital Agency platform running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
