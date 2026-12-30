export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = (phoneDigits || '923459714617').replace(/[^0-9]/g, '') || '923459714617';
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function discountPercent(price: number, compareAt: number): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function statusTextClass(status: string): string {
  switch (status) {
    case 'Completed':
    case 'Delivered':
    case 'Replied':
    case 'Active':
      return 'text-emerald-700 font-semibold';
    case 'In Progress':
    case 'Processing':
    case 'Shipped':
    case 'In Review':
      return 'text-blue-700 font-semibold';
    case 'Review':
    case 'Pending':
    case 'New':
      return 'text-amber-700 font-semibold';
    case 'Cancelled':
    case 'Inactive':
      return 'text-rose-700 font-semibold';
    default:
      return 'text-slate-600 font-medium';
  }
}

export function roleLabel(role: string): string {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'admin') return 'Admin / Staff';
  return 'Customer';
}

export function safeExternalUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return '';
  } catch {
    return '';
  }
}
