import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type { FaqItem, MediaAsset, PricingPlan, Testimonial, User, WebsiteSettings } from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { safeExternalUrl } from '../lib/format.ts';

interface AdminCmsPanelProps {
  token: string;
  mode: 'cms' | 'settings';
  settings: WebsiteSettings;
  pricingPlans: PricingPlan[];
  mediaAssets: MediaAsset[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  currentUser: User;
  onChanged: () => Promise<void>;
  onUserUpdated: (user: User) => void;
  onFlash: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminCmsPanel({
  token,
  mode,
  settings,
  pricingPlans,
  mediaAssets,
  testimonials,
  faqs,
  currentUser,
  onChanged,
  onUserUpdated,
  onFlash,
  onError,
}: AdminCmsPanelProps) {
  const [cmsTab, setCmsTab] = useState<'sections' | 'hero' | 'about' | 'pricing' | 'media' | 'contact' | 'testimonials' | 'faqs'>('sections');
  const [draft, setDraft] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  // Pricing plan form
  const [plnName, setPlnName] = useState('');
  const [plnAudience, setPlnAudience] = useState('');
  const [plnPrice, setPlnPrice] = useState('');
  const [plnCadence, setPlnCadence] = useState('One-time setup');
  const [plnBadge, setPlnBadge] = useState('');
  const [plnHighlights, setPlnHighlights] = useState('');
  const [plnFeatured, setPlnFeatured] = useState(false);

  // Media add form
  const [medTitle, setMedTitle] = useState('');
  const [medUrl, setMedUrl] = useState('');
  const [medCat, setMedCat] = useState('Products');

  // Testimonial add form
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tCompany, setTCompany] = useState('');
  const [tOutcome, setTOutcome] = useState('');
  const [tQuote, setTQuote] = useState('');

  // FAQ add form
  const [fQuestion, setFQuestion] = useState('');
  const [fAnswer, setFAnswer] = useState('');

  // Admin profile & password
  const [adminName, setAdminName] = useState(currentUser.name);
  const [adminPhone, setAdminPhone] = useState(currentUser.phone);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  async function saveSettings(e?: React.FormEvent, nextOverride?: WebsiteSettings) {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/cms/settings', {
        method: 'PUT',
        token,
        body: nextOverride || draft,
      });
      await onChanged();
      onFlash('Website CMS settings saved and published live.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  function moveSection(index: number, direction: -1 | 1) {
    const sorted = [...draft.homepageSections].sort((a, b) => a.order - b.order);
    const target = index + direction;
    if (target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    const reordered = sorted.map((s, idx) => ({ ...s, order: idx + 1 }));
    setDraft({ ...draft, homepageSections: reordered });
  }

  function toggleSectionVisibility(id: string) {
    const next = draft.homepageSections.map((s) =>
      s.id === id ? { ...s, visible: !s.visible } : s
    );
    setDraft({ ...draft, homepageSections: next });
  }

  async function addPricingPlan(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/cms/pricing', {
        method: 'POST',
        token,
        body: {
          name: plnName,
          audience: plnAudience,
          priceLabel: plnPrice,
          cadence: plnCadence,
          offerBadge: plnBadge,
          highlights: plnHighlights.split('\n').map((s) => s.trim()).filter(Boolean),
          featured: plnFeatured,
        },
      });
      setPlnName('');
      setPlnAudience('');
      setPlnPrice('');
      setPlnBadge('');
      setPlnHighlights('');
      setPlnFeatured(false);
      await onChanged();
      onFlash('Pricing package published.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add pricing plan.');
    }
  }

  async function togglePlanFeatured(plan: PricingPlan) {
    try {
      await apiRequest(`/api/admin/cms/pricing/${plan.id}`, {
        method: 'PUT',
        token,
        body: { featured: !plan.featured },
      });
      await onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update plan.');
    }
  }

  async function deletePlan(id: string) {
    try {
      await apiRequest(`/api/admin/cms/pricing/${id}`, { method: 'DELETE', token });
      await onChanged();
      onFlash('Pricing package deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete plan.');
    }
  }

  async function addMedia(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/cms/media', {
        method: 'POST',
        token,
        body: { title: medTitle, url: medUrl, category: medCat },
      });
      setMedTitle('');
      setMedUrl('');
      await onChanged();
      onFlash('Media asset added to library.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add media asset.');
    }
  }

  async function deleteMedia(id: string) {
    try {
      await apiRequest(`/api/admin/cms/media/${id}`, { method: 'DELETE', token });
      await onChanged();
      onFlash('Media asset removed.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete media.');
    }
  }

  async function addTestimonial(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/cms/testimonials', {
        method: 'POST',
        token,
        body: { name: tName, role: tRole, company: tCompany, outcome: tOutcome, quote: tQuote },
      });
      setTName('');
      setTRole('');
      setTCompany('');
      setTOutcome('');
      setTQuote('');
      await onChanged();
      onFlash('Testimonial published.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add testimonial.');
    }
  }

  async function deleteTestimonial(id: string) {
    try {
      await apiRequest(`/api/admin/cms/testimonials/${id}`, { method: 'DELETE', token });
      await onChanged();
      onFlash('Testimonial deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete testimonial.');
    }
  }

  async function addFaq(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/cms/faqs', {
        method: 'POST',
        token,
        body: { question: fQuestion, answer: fAnswer },
      });
      setFQuestion('');
      setFAnswer('');
      await onChanged();
      onFlash('FAQ added.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add FAQ.');
    }
  }

  async function deleteFaq(id: string) {
    try {
      await apiRequest(`/api/admin/cms/faqs/${id}`, { method: 'DELETE', token });
      await onChanged();
      onFlash('FAQ deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete FAQ.');
    }
  }

  async function saveAdminProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/api/profile', {
        method: 'PUT',
        token,
        body: { name: adminName, phone: adminPhone, company: currentUser.company },
      });
      onUserUpdated(res.user);
      onFlash('Admin profile updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/profile/password', {
        method: 'PUT',
        token,
        body: { currentPassword: curPass, newPassword: newPass },
      });
      setCurPass('');
      setNewPass('');
      onFlash('Password changed successfully.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not update password.');
    }
  }

  if (mode === 'settings') {
    return (
      <div className="space-y-6">
        <form onSubmit={(e) => saveSettings(e)} className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Company & Brand Settings</h2>
              <p className="text-xs text-slate-500">Controls logo, Skardu location, official WhatsApp number & group, and alert preferences.</p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Brand Name</label>
              <input type="text" value={draft.brandName} onChange={(e) => setDraft({ ...draft, brandName: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Header Logo Wordmark</label>
              <input type="text" value={draft.logoText} onChange={(e) => setDraft({ ...draft, logoText: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Logo Image URL</label>
              <div className="mt-1 flex items-center gap-3">
                <img
                  src={safeExternalUrl(draft.logoImageUrl || '/assets/aistudio/image_02c8c294.png')}
                  alt="Logo preview"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-full border border-slate-200 object-cover"
                />
                <input type="text" value={draft.logoImageUrl} onChange={(e) => setDraft({ ...draft, logoImageUrl: e.target.value })} className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">WhatsApp Number (digits only)</label>
              <input type="text" value={draft.whatsappNumber} onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Display Phone Number</label>
              <input type="text" value={draft.contactPhone} onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">WhatsApp Group / Community URL</label>
              <input type="url" value={draft.whatsappGroupUrl} onChange={(e) => setDraft({ ...draft, whatsappGroupUrl: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Contact Email</label>
              <input type="email" value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Working Hours</label>
              <input type="text" value={draft.businessHours} onChange={(e) => setDraft({ ...draft, businessHours: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Office Location</label>
              <input type="text" value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-700">Notification Preferences</p>
            <div className="mt-3 flex flex-wrap gap-6 text-sm text-slate-700">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.notifications.emailOnInquiry}
                  onChange={(e) => setDraft({ ...draft, notifications: { ...draft.notifications, emailOnInquiry: e.target.checked } })}
                />
                Email alerts on new inquiry
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.notifications.emailOnOrder}
                  onChange={(e) => setDraft({ ...draft, notifications: { ...draft.notifications, emailOnOrder: e.target.checked } })}
                />
                Email alerts on new order
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.notifications.whatsappAlerts}
                  onChange={(e) => setDraft({ ...draft, notifications: { ...draft.notifications, whatsappAlerts: e.target.checked } })}
                />
                WhatsApp lead routing enabled
              </label>
            </div>
          </div>
        </form>

        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveAdminProfile} className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-bold text-slate-900">Admin Profile</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Email</label>
                <input type="text" disabled value={currentUser.email} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input type="text" required value={adminName} onChange={(e) => setAdminName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone</label>
                <input type="text" value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
              <button type="submit" className="h-10 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-blue-600">
                Save Profile
              </button>
            </div>
          </form>

          <form onSubmit={updatePassword} className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-bold text-slate-900">Password Management</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Current Password</label>
                <input type="password" required value={curPass} onChange={(e) => setCurPass(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">New Password</label>
                <input type="password" required minLength={6} value={newPass} onChange={(e) => setNewPass(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
              <button type="submit" className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-500">
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-200/70 p-1">
        {[
          { key: 'sections', label: 'Page Sections' },
          { key: 'hero', label: 'Hero & Banner' },
          { key: 'about', label: 'About & Stats' },
          { key: 'pricing', label: 'Pricing & Offers' },
          { key: 'media', label: 'Media Library' },
          { key: 'contact', label: 'SEO & Socials' },
          { key: 'testimonials', label: 'Testimonials' },
          { key: 'faqs', label: 'FAQs' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setCmsTab(t.key as typeof cmsTab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              cmsTab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Homepage Section Reordering & Visibility */}
      {cmsTab === 'sections' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Homepage Section Builder</h2>
              <p className="text-xs text-slate-500">Reorder or show/hide public homepage sections without editing source code.</p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveSettings()}
              className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {saving ? 'Saving Layout...' : 'Publish Section Order'}
            </button>
          </div>

          <ul className="mt-4 divide-y divide-slate-100">
            {[...draft.homepageSections].sort((a, b) => a.order - b.order).map((sec, idx, arr) => (
              <li key={sec.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 font-mono text-xs text-slate-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className={`text-sm font-semibold ${sec.visible ? 'text-slate-900' : 'text-slate-400 line-through'}`}>
                      {sec.label}
                    </p>
                    <p className="text-xs text-slate-500">{sec.visible ? 'Visible on homepage' : 'Hidden from public view'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label={`Move ${sec.label} up`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === arr.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label={`Move ${sec.label} down`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSectionVisibility(sec.id)}
                    aria-label={`Toggle ${sec.label} visibility`}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                      sec.visible
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {sec.visible ? 'Shown' : 'Hidden'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hero & Banner */}
      {cmsTab === 'hero' && (
        <form onSubmit={(e) => saveSettings(e)} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Homepage Hero & Announcement Banner</h2>
              <p className="text-xs text-slate-500">Changes saved here reflect immediately on the public homepage.</p>
            </div>
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60">
              {saving ? 'Publishing...' : 'Publish Changes'}
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Hero Headline</label>
            <input type="text" value={draft.heroHeadline} onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Hero Subtitle</label>
            <textarea rows={3} value={draft.heroSubtitle} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Primary Button Label</label>
              <input type="text" value={draft.heroPrimaryCta} onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Secondary Button Label</label>
              <input type="text" value={draft.heroSecondaryCta} onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={draft.showAnnouncement} onChange={(e) => setDraft({ ...draft, showAnnouncement: e.target.checked })} />
              Show top announcement banner
            </label>
            <input type="text" value={draft.announcementBanner} onChange={(e) => setDraft({ ...draft, announcementBanner: e.target.value })} className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
        </form>
      )}

      {/* About & Stats */}
      {cmsTab === 'about' && (
        <form onSubmit={(e) => saveSettings(e)} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-bold text-slate-900">About Section & Key Statistics</h2>
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500">
              {saving ? 'Publishing...' : 'Publish Changes'}
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">About Heading</label>
            <input type="text" value={draft.aboutHeading} onChange={(e) => setDraft({ ...draft, aboutHeading: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">About Copy</label>
            <textarea rows={3} value={draft.aboutBody} onChange={(e) => setDraft({ ...draft, aboutBody: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Mission / What We Offer</label>
            <textarea rows={2} value={draft.aboutMission} onChange={(e) => setDraft({ ...draft, aboutMission: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm" />
          </div>
          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
            {draft.stats.map((st, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <input
                  type="text"
                  value={st.value}
                  onChange={(e) => {
                    const next = [...draft.stats];
                    next[idx] = { ...st, value: e.target.value };
                    setDraft({ ...draft, stats: next });
                  }}
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 font-mono text-xs font-semibold"
                />
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const next = [...draft.stats];
                    next[idx] = { ...st, label: e.target.value };
                    setDraft({ ...draft, stats: next });
                  }}
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={st.detail}
                  onChange={(e) => {
                    const next = [...draft.stats];
                    next[idx] = { ...st, detail: e.target.value };
                    setDraft({ ...draft, stats: next });
                  }}
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs text-slate-600"
                />
              </div>
            ))}
          </div>
        </form>
      )}

      {/* Pricing & Special Offers Manager */}
      {cmsTab === 'pricing' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={addPricingPlan} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-slate-900">Add Pricing Plan / Offer</h3>
            <input type="text" required placeholder="Plan name (e.g. Launch Bundle) *" value={plnName} onChange={(e) => setPlnName(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <input type="text" placeholder="Target audience" value={plnAudience} onChange={(e) => setPlnAudience(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required placeholder="Price (e.g. PKR 65,000) *" value={plnPrice} onChange={(e) => setPlnPrice(e.target.value)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Cadence" value={plnCadence} onChange={(e) => setPlnCadence(e.target.value)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <input type="text" placeholder="Offer highlight (e.g. Save 20%)" value={plnBadge} onChange={(e) => setPlnBadge(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <textarea rows={4} placeholder="Features (one per line)" value={plnHighlights} onChange={(e) => setPlnHighlights(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={plnFeatured} onChange={(e) => setPlnFeatured(e.target.checked)} />
              Highlight as featured dark plan
            </label>
            <button type="submit" className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500">
              <Plus className="h-3.5 w-3.5" /> Publish Plan
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {pricingPlans.map((plan) => (
              <div key={plan.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-base font-bold text-slate-900">{plan.name}</p>
                    <p className="text-xs text-slate-500">{plan.audience}</p>
                    <p className="mt-1 font-mono text-sm font-bold text-blue-700">
                      {plan.priceLabel} <span className="font-sans text-xs font-normal text-slate-500">· {plan.cadence}</span>
                    </p>
                    {plan.offerBadge && <p className="mt-0.5 text-xs font-semibold text-emerald-700">{plan.offerBadge}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePlanFeatured(plan)}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      {plan.featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button type="button" onClick={() => deletePlan(plan.id)} aria-label="Delete plan" className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <ul className="mt-3 space-y-1 text-xs text-slate-600">
                  {plan.highlights.map((h, i) => (
                    <li key={i}>· {h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Media Library Manager */}
      {cmsTab === 'media' && (
        <div className="space-y-6">
          <form onSubmit={addMedia} className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-display text-base font-bold text-slate-900">Media Library</h3>
            <p className="text-xs text-slate-500">All brand visuals and studio product photography available for reuse across products, services, and portfolio.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <input type="text" required placeholder="Asset title *" value={medTitle} onChange={(e) => setMedTitle(e.target.value)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" required placeholder="Image URL (https:// or /assets/...)" value={medUrl} onChange={(e) => setMedUrl(e.target.value)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm sm:col-span-2" />
              <button type="submit" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500">
                <Plus className="h-3.5 w-3.5" /> Add Asset
              </button>
            </div>
            <div className="mt-2">
              <input type="text" placeholder="Category (optional)" value={medCat} onChange={(e) => setMedCat(e.target.value)} className="h-8 w-48 rounded-lg border border-slate-200 px-3 text-xs" />
            </div>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mediaAssets.map((asset) => (
              <div key={asset.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img
                  src={safeExternalUrl(asset.url)}
                  alt={asset.title}
                  referrerPolicy="no-referrer"
                  className="h-44 w-full object-cover bg-slate-100"
                />
                <div className="p-4">
                  <p className="truncate font-display text-sm font-semibold text-slate-900">{asset.title}</p>
                  <p className="text-xs text-slate-500">{asset.category} · {asset.source}</p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(asset.url);
                        onFlash(`Copied URL for "${asset.title}".`);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy URL
                    </button>
                    {asset.source === 'Custom URL' && (
                      <button type="button" onClick={() => deleteMedia(asset.id)} aria-label="Delete media" className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SEO & Social Links */}
      {cmsTab === 'contact' && (
        <form onSubmit={(e) => saveSettings(e)} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-bold text-slate-900">SEO Metadata & Social Media Links</h2>
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500">
              {saving ? 'Saving...' : 'Save SEO & Links'}
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">SEO Title</label>
            <input type="text" value={draft.seoTitle} onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">SEO Description</label>
            <textarea rows={2} value={draft.seoDescription} onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Facebook URL</label>
              <input type="url" value={draft.socialLinks.facebook} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks, facebook: e.target.value } })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Instagram URL</label>
              <input type="url" value={draft.socialLinks.instagram} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks, instagram: e.target.value } })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">LinkedIn URL</label>
              <input type="url" value={draft.socialLinks.linkedin} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks, linkedin: e.target.value } })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">YouTube URL</label>
              <input type="url" value={draft.socialLinks.youtube} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks, youtube: e.target.value } })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
          </div>
        </form>
      )}

      {/* Testimonials */}
      {cmsTab === 'testimonials' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={addTestimonial} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-slate-900">Add Client Testimonial</h3>
            <input type="text" required placeholder="Client Name *" value={tName} onChange={(e) => setTName(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Role" value={tRole} onChange={(e) => setTRole(e.target.value)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
              <input type="text" placeholder="Company" value={tCompany} onChange={(e) => setTCompany(e.target.value)} className="h-9 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            <input type="text" placeholder="Outcome (e.g., 3x sales in 60 days)" value={tOutcome} onChange={(e) => setTOutcome(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <textarea required rows={3} placeholder="Testimonial quote *" value={tQuote} onChange={(e) => setTQuote(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <button type="submit" className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500">
              <Plus className="h-3.5 w-3.5" /> Add Testimonial
            </button>
          </form>
          <div className="space-y-3 lg:col-span-7">
            {testimonials.map((t) => (
              <div key={t.id} className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">{t.name} <span className="font-normal text-slate-500">· {t.role}, {t.company}</span></p>
                  <p className="mt-1 text-sm text-slate-600">“{t.quote}”</p>
                  {t.outcome && <p className="mt-1 font-mono text-xs text-blue-700">{t.outcome}</p>}
                </div>
                <button type="button" onClick={() => deleteTestimonial(t.id)} aria-label="Delete testimonial" className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQs */}
      {cmsTab === 'faqs' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={addFaq} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-slate-900">Add FAQ</h3>
            <input type="text" required placeholder="Question *" value={fQuestion} onChange={(e) => setFQuestion(e.target.value)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm" />
            <textarea required rows={4} placeholder="Answer *" value={fAnswer} onChange={(e) => setFAnswer(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
            <button type="submit" className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500">
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </button>
          </form>
          <div className="space-y-3 lg:col-span-7">
            {faqs.map((faq) => (
              <div key={faq.id} className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">{faq.question}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{faq.answer}</p>
                </div>
                <button type="button" onClick={() => deleteFaq(faq.id)} aria-label="Delete FAQ" className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
