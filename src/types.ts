export type UserRole = 'super_admin' | 'admin' | 'customer';

export type ProjectStatus = 'Pending' | 'In Progress' | 'Review' | 'Completed' | 'Cancelled';
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
export type InquiryStatus = 'New' | 'In Review' | 'Replied' | 'Closed';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  role: UserRole;
  active: boolean;
  avatarColor: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: 'product' | 'service' | 'portfolio';
  description: string;
}

export interface Service {
  id: string;
  title: string;
  category: string;
  description: string;
  deliverables: string[];
  pricePKR: number;
  priceLabel: string;
  turnaround: string;
  imageUrl: string;
  published: boolean;
  featured: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  pricePKR: number;
  compareAtPKR: number;
  stock: number;
  sku: string;
  imageUrl: string;
  accentTone: string;
  published: boolean;
  featured: boolean;
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  client: string;
  category: string;
  summary: string;
  metric: string;
  completedYear: string;
  imageUrl: string;
  liveUrl: string;
  featured: boolean;
  accentTone: string;
}

export interface ProjectNote {
  id: string;
  author: string;
  role: UserRole;
  text: string;
  createdAt: string;
}

export interface Project {
  id: string;
  code: string;
  title: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  serviceTitle: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  budgetPKR: number;
  deadline: string;
  notes: ProjectNote[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPricePKR: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItem[];
  totalPKR: number;
  status: OrderStatus;
  paymentMethod: string;
  shippingAddress: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  subject: string;
  message: string;
  serviceContext: string;
  status: InquiryStatus;
  reply: string;
  repliedAt: string;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  quote: string;
  outcome: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  order: number;
}

export interface StatMetric {
  label: string;
  value: string;
  detail: string;
}

export interface HomepageSection {
  id: 'about' | 'services' | 'products' | 'portfolio' | 'projects' | 'pricing' | 'testimonials' | 'faq' | 'contact';
  label: string;
  visible: boolean;
  order: number;
}

export interface PricingPlan {
  id: string;
  name: string;
  audience: string;
  priceLabel: string;
  cadence: string;
  offerBadge: string;
  highlights: string[];
  featured: boolean;
  order: number;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  category: string;
  source: 'Brand Asset' | 'Studio Photography' | 'Custom URL';
  createdAt: string;
}

export interface WebsiteSettings {
  brandName: string;
  brandTagline: string;
  logoText: string;
  logoImageUrl: string;
  announcementBanner: string;
  showAnnouncement: boolean;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  aboutHeading: string;
  aboutBody: string;
  aboutMission: string;
  stats: StatMetric[];
  homepageSections: HomepageSection[];
  contactPhone: string;
  whatsappNumber: string;
  whatsappGroupUrl: string;
  contactEmail: string;
  address: string;
  businessHours: string;
  seoTitle: string;
  seoDescription: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    linkedin: string;
    youtube: string;
  };
  notifications: {
    emailOnInquiry: boolean;
    emailOnOrder: boolean;
    whatsappAlerts: boolean;
  };
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'project' | 'inquiry' | 'system';
  read: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  entity: string;
  timestamp: string;
}

export interface PublicSiteData {
  settings: WebsiteSettings;
  categories: Category[];
  services: Service[];
  products: Product[];
  portfolio: PortfolioItem[];
  pricingPlans: PricingPlan[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  summary: {
    activeClients: number;
    completedProjects: number;
    totalServices: number;
    totalProducts: number;
  };
}

export interface AdminOverviewData {
  kpis: {
    totalRevenuePKR: number;
    totalCustomers: number;
    activeProjects: number;
    completedProjects: number;
    pendingOrders: number;
    newInquiries: number;
    totalProducts: number;
    totalServices: number;
  };
  revenueSeries: Array<{
    month: string;
    revenue: number;
    orders: number;
    projects: number;
  }>;
  orderStatusBreakdown: Array<{
    name: string;
    value: number;
  }>;
  projectStatusBreakdown: Array<{
    name: string;
    value: number;
  }>;
  recentOrders: Order[];
  recentActivities: ActivityItem[];
}
