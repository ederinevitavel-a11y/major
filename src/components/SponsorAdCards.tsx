import React, { useState } from 'react';
import { SponsorAdAccent, SponsorAdSlot } from '../types';
import {
  DEFAULT_SPONSOR_ADS,
  sanitizeSafeHttpUrl,
  saveSponsorAds,
} from '../services/firestoreService';
import {
  Megaphone,
  ArrowUpRight,
  Pencil,
  Store,
  X,
  Check,
  Loader2,
  RotateCcw,
  Image as ImageIcon,
  Link2,
  AlertCircle,
} from 'lucide-react';

interface SponsorAdCardsProps {
  slots: SponsorAdSlot[];
  isAdmin: boolean;
  updatedBy?: string;
}

const ACCENT_STYLES: Record<
  SponsorAdAccent,
  {
    label: string;
    swatch: string;
    topBar: string;
    activeBorder: string;
    activeSurface: string;
    kicker: string;
    iconBox: string;
    title: string;
    ctaBox: string;
  }
> = {
  amber: {
    label: 'Dourado',
    swatch: 'bg-amber-500',
    topBar: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500',
    activeBorder:
      'border border-amber-400/80 hover:border-amber-300 dark:border-amber-500/60 dark:hover:border-amber-400 shadow-lg shadow-amber-500/15 hover:shadow-amber-500/25',
    activeSurface:
      'bg-gradient-to-br from-white via-amber-50/50 to-amber-100/80 dark:from-[#17161e] dark:via-[#1b1820] dark:to-amber-950/55',
    kicker: 'text-amber-700 dark:text-amber-400',
    iconBox:
      'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/90 dark:text-amber-300 dark:border-amber-600/70 ring-2 ring-amber-400/20',
    title: 'text-slate-950 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300',
    ctaBox:
      'bg-gradient-to-r from-amber-500 to-orange-500 group-hover:from-amber-400 group-hover:to-orange-400 text-slate-950 shadow-md shadow-amber-500/25',
  },
  blue: {
    label: 'Azul',
    swatch: 'bg-blue-500',
    topBar: 'bg-gradient-to-r from-blue-500 via-sky-400 to-indigo-500',
    activeBorder:
      'border border-blue-400/80 hover:border-blue-300 dark:border-blue-500/60 dark:hover:border-blue-400 shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25',
    activeSurface:
      'bg-gradient-to-br from-white via-blue-50/50 to-indigo-100/75 dark:from-[#0f172a] dark:via-[#101c38] dark:to-blue-950/60',
    kicker: 'text-blue-700 dark:text-sky-400',
    iconBox:
      'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950/90 dark:text-blue-300 dark:border-blue-600/70 ring-2 ring-blue-400/20',
    title: 'text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-300',
    ctaBox:
      'bg-gradient-to-r from-blue-600 to-indigo-600 group-hover:from-blue-500 group-hover:to-indigo-500 text-white shadow-md shadow-blue-500/25',
  },
  emerald: {
    label: 'Verde',
    swatch: 'bg-emerald-500',
    topBar: 'bg-gradient-to-r from-emerald-400 via-teal-400 to-green-500',
    activeBorder:
      'border border-emerald-400/80 hover:border-emerald-300 dark:border-emerald-500/60 dark:hover:border-emerald-400 shadow-lg shadow-emerald-500/15 hover:shadow-emerald-500/25',
    activeSurface:
      'bg-gradient-to-br from-white via-emerald-50/50 to-teal-100/75 dark:from-[#0e191b] dark:via-[#0e2120] dark:to-emerald-950/55',
    kicker: 'text-emerald-700 dark:text-emerald-400',
    iconBox:
      'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/90 dark:text-emerald-300 dark:border-emerald-600/70 ring-2 ring-emerald-400/20',
    title: 'text-slate-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300',
    ctaBox:
      'bg-gradient-to-r from-emerald-600 to-teal-600 group-hover:from-emerald-500 group-hover:to-teal-500 text-white shadow-md shadow-emerald-500/25',
  },
  purple: {
    label: 'Roxo',
    swatch: 'bg-purple-500',
    topBar: 'bg-gradient-to-r from-purple-500 via-fuchsia-400 to-violet-500',
    activeBorder:
      'border border-purple-400/80 hover:border-purple-300 dark:border-purple-500/60 dark:hover:border-purple-400 shadow-lg shadow-purple-500/15 hover:shadow-purple-500/25',
    activeSurface:
      'bg-gradient-to-br from-white via-purple-50/50 to-violet-100/75 dark:from-[#161224] dark:via-[#1c1532] dark:to-purple-950/55',
    kicker: 'text-purple-700 dark:text-purple-300',
    iconBox:
      'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-950/90 dark:text-purple-300 dark:border-purple-600/70 ring-2 ring-purple-400/20',
    title: 'text-slate-950 dark:text-white group-hover:text-purple-700 dark:group-hover:text-purple-300',
    ctaBox:
      'bg-gradient-to-r from-purple-600 to-violet-600 group-hover:from-purple-500 group-hover:to-violet-500 text-white shadow-md shadow-purple-500/25',
  },
  rose: {
    label: 'Vermelho',
    swatch: 'bg-rose-500',
    topBar: 'bg-gradient-to-r from-rose-500 via-red-400 to-orange-500',
    activeBorder:
      'border border-rose-400/80 hover:border-rose-300 dark:border-rose-500/60 dark:hover:border-rose-400 shadow-lg shadow-rose-500/15 hover:shadow-rose-500/25',
    activeSurface:
      'bg-gradient-to-br from-white via-rose-50/50 to-red-100/75 dark:from-[#1c1118] dark:via-[#25131d] dark:to-rose-950/55',
    kicker: 'text-rose-700 dark:text-rose-400',
    iconBox:
      'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/90 dark:text-rose-300 dark:border-rose-600/70 ring-2 ring-rose-400/20',
    title: 'text-slate-950 dark:text-white group-hover:text-rose-700 dark:group-hover:text-rose-300',
    ctaBox:
      'bg-gradient-to-r from-rose-600 to-red-600 group-hover:from-rose-500 group-hover:to-red-500 text-white shadow-md shadow-rose-500/25',
  },
};

export const SponsorAdCards: React.FC<SponsorAdCardsProps> = ({
  slots,
  isAdmin,
  updatedBy,
}) => {
  const displaySlots =
    slots.length === DEFAULT_SPONSOR_ADS.length ? slots : DEFAULT_SPONSOR_ADS;
  const [editingSlot, setEditingSlot] = useState<SponsorAdSlot | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Form state for editing modal
  const [formStatus, setFormStatus] = useState<'available' | 'active'>('active');
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formBadge, setFormBadge] = useState('');
  const [formCtaLabel, setFormCtaLabel] = useState('');
  const [formLinkUrl, setFormLinkUrl] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formAccent, setFormAccent] = useState<SponsorAdAccent>('amber');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openEditor = (slot: SponsorAdSlot) => {
    setEditingSlot(slot);
    setFormStatus(slot.status);
    setFormTitle(slot.title);
    setFormSubtitle(slot.subtitle);
    setFormBadge(slot.badge);
    setFormCtaLabel(slot.ctaLabel);
    setFormLinkUrl(slot.linkUrl || '');
    setFormImageUrl(slot.imageUrl || '');
    setFormAccent(slot.accentColor || 'amber');
    setErrorMsg(null);
  };

  const handleResetSlotToAvailable = () => {
    if (!editingSlot) return;
    const def =
      DEFAULT_SPONSOR_ADS.find(d => d.id === editingSlot.id) || DEFAULT_SPONSOR_ADS[0];
    setFormStatus('available');
    setFormTitle(def.title);
    setFormSubtitle(def.subtitle);
    setFormBadge(def.badge);
    setFormCtaLabel(def.ctaLabel);
    setFormLinkUrl('');
    setFormImageUrl('');
    setFormAccent(def.accentColor);
    setErrorMsg(null);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    setErrorMsg(null);

    if (formLinkUrl.trim() && !sanitizeSafeHttpUrl(formLinkUrl)) {
      setErrorMsg('Link de destino inválido. Use um endereço completo começando com https://');
      return;
    }
    if (formImageUrl.trim() && !sanitizeSafeHttpUrl(formImageUrl)) {
      setErrorMsg('URL da imagem inválida. Use um endereço completo começando com https://');
      return;
    }

    setSaving(true);
    try {
      const updatedSlots = displaySlots.map(s =>
        s.id === editingSlot.id
          ? {
              ...s,
              status: formStatus,
              title: formTitle.trim() || s.title,
              subtitle: formSubtitle.trim() || s.subtitle,
              badge:
                formBadge.trim() ||
                (formStatus === 'active' ? 'Patrocinador' : 'Disponível'),
              ctaLabel:
                formCtaLabel.trim() ||
                (formStatus === 'active' ? 'Acessar' : 'Anunciar aqui'),
              linkUrl: sanitizeSafeHttpUrl(formLinkUrl),
              imageUrl: sanitizeSafeHttpUrl(formImageUrl),
              accentColor: formAccent,
              updatedAt: new Date().toISOString(),
            }
          : s
      );

      await saveSponsorAds(updatedSlots, updatedBy);
      setBrokenImages(prev => ({ ...prev, [editingSlot.id]: false }));
      setEditingSlot(null);
    } catch (err) {
      console.error('Erro ao salvar card de anúncio:', err);
      setErrorMsg('Não foi possível salvar o anúncio. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Espaços Parceiros e Anúncios"
      className="relative overflow-hidden rounded-3xl border border-amber-400/50 dark:border-amber-500/40 bg-gradient-to-br from-amber-50/60 via-white to-slate-50 dark:from-[#131b31] dark:via-[#0f172a] dark:to-[#171226] p-4 sm:p-5 shadow-xl shadow-slate-900/5 dark:shadow-black/50 space-y-3.5"
    >
      {/* Top luminous showcase sheen */}
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent pointer-events-none" />
      <div className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-amber-500/12 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-blue-500/12 blur-3xl pointer-events-none" />

      {/* Prominent section header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-md shadow-amber-500/25 shrink-0">
            <Megaphone className="h-4 w-4" />
          </div>
          <h2 className="text-sm sm:text-base font-black tracking-tight text-slate-950 dark:text-white">
            Parceiros & Anúncios
          </h2>
        </div>
      </div>

      {/* 8 Sponsor Cards Grid: full-width 1-col on mobile, 2-col on tablet, 4-col (2 rows of 4) on desktop */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {displaySlots.map(slot => {
          const accent = ACCENT_STYLES[slot.accentColor] || ACCENT_STYLES.amber;
          const isActive = slot.status === 'active';
          const safeLink = sanitizeSafeHttpUrl(slot.linkUrl);
          const safeImage = !brokenImages[slot.id]
            ? sanitizeSafeHttpUrl(slot.imageUrl)
            : '';

          const cardClasses = isActive
            ? `group relative overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 min-w-0 flex flex-col justify-between ${accent.activeBorder} ${accent.activeSurface}`
            : `group relative overflow-hidden rounded-2xl border border-slate-300 hover:border-amber-400 dark:border-slate-600/80 dark:hover:border-amber-400/70 bg-gradient-to-br from-white to-slate-50 dark:from-slate-800/70 dark:to-slate-900/90 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md min-w-0 flex flex-col justify-between`;

          const cardInner = (
            <>
              {/* Top Accent Bar */}
              <div
                className={`h-1 w-full shrink-0 ${
                  isActive
                    ? accent.topBar
                    : 'bg-gradient-to-r from-slate-300 via-amber-400/60 to-slate-300 dark:from-slate-700 dark:via-amber-500/40 dark:to-slate-700'
                }`}
              />

              <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3.5 min-w-0">
                {/* Top Row: Clean Unboxed Kicker + Admin Edit */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span
                    className={`text-[11px] font-extrabold uppercase tracking-wider truncate ${
                      isActive
                        ? accent.kicker
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {slot.badge} · #{slot.slotNumber}
                  </span>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        openEditor(slot);
                      }}
                      title={`Editar Espaço #${slot.slotNumber}`}
                      className="inline-flex items-center gap-1 min-h-[28px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>

                {/* Middle Row: Hero Logo + Large Brand Title + Description */}
                <div className="space-y-2.5 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-13 w-13 sm:h-14 sm:w-14 rounded-2xl border flex items-center justify-center shrink-0 overflow-hidden shadow-sm ${
                        isActive
                          ? accent.iconBox
                          : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                      }`}
                    >
                      {safeImage ? (
                        <img
                          src={safeImage}
                          alt={slot.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages(prev => ({ ...prev, [slot.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : isActive ? (
                        <Store className="h-6 w-6" />
                      ) : (
                        <Megaphone className="h-5 w-5" />
                      )}
                    </div>

                    <h3
                      className={`min-w-0 flex-1 leading-[1.12] transition-colors line-clamp-2 ${
                        isActive
                          ? `text-lg sm:text-[21px] font-black tracking-tight ${accent.title}`
                          : 'text-base sm:text-lg font-extrabold tracking-tight text-slate-800 dark:text-slate-100'
                      }`}
                      title={slot.title}
                    >
                      {slot.title}
                    </h3>
                  </div>

                  <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {slot.subtitle}
                  </p>
                </div>

                {/* Bottom High-Contrast Action Button */}
                <div
                  className={`flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl transition-all ${
                    isActive
                      ? accent.ctaBox
                      : 'bg-amber-500/10 group-hover:bg-amber-500/20 border border-amber-400/40 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <span className="text-xs font-black tracking-wide truncate">
                    {slot.ctaLabel}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </>
          );

          if (safeLink) {
            return (
              <a
                key={slot.id}
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                className={`${cardClasses} cursor-pointer`}
              >
                {cardInner}
              </a>
            );
          }

          if (isAdmin) {
            return (
              <div
                key={slot.id}
                role="button"
                tabIndex={0}
                onClick={() => openEditor(slot)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openEditor(slot);
                  }
                }}
                className={`${cardClasses} cursor-pointer`}
              >
                {cardInner}
              </div>
            );
          }

          return (
            <div key={slot.id} className={cardClasses}>
              {cardInner}
            </div>
          );
        })}
      </div>

      {/* Admin Edit Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center justify-center shrink-0">
                  <Megaphone className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Configurar Espaço Anúncio #{editingSlot.slotNumber}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Visível no topo de todas as abas para os membros
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="p-4 sm:p-5 space-y-4 max-h-[85dvh] overflow-y-auto pb-safe">
              {errorMsg && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Status Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormStatus('active');
                    if (formBadge === 'Disponível') setFormBadge('Patrocinador');
                    if (formCtaLabel === 'Anunciar aqui') setFormCtaLabel('Acessar');
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    formStatus === 'active'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Anúncio Ativo (Vendido)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormStatus('available');
                    if (formBadge === 'Patrocinador') setFormBadge('Disponível');
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    formStatus === 'available'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Espaço Disponível (À venda)
                </button>
              </div>

              {/* Title + Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Título / Marca
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    required
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Ex: Rei dos Coins"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Selo / Tag
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={formBadge}
                    onChange={e => setFormBadge(e.target.value)}
                    placeholder="Patrocinador"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Subtitle */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Descrição curta (até 90 caracteres)
                </label>
                <input
                  type="text"
                  maxLength={90}
                  required
                  value={formSubtitle}
                  onChange={e => setFormSubtitle(e.target.value)}
                  placeholder="Ex: Tibia Coins na hora • Cupom MAJOR5 no site"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Link + CTA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Link2 className="h-3 w-3" />
                      Link (Site / WhatsApp / Discord)
                    </span>
                  </label>
                  <input
                    type="url"
                    maxLength={300}
                    value={formLinkUrl}
                    onChange={e => setFormLinkUrl(e.target.value)}
                    placeholder="https://wa.me/5511999999999"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Texto do Link
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={formCtaLabel}
                    onChange={e => setFormCtaLabel(e.target.value)}
                    placeholder="Acessar"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Image URL */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon className="h-3 w-3" />
                    URL da Logo / Imagem (opcional, https://)
                  </span>
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="url"
                    maxLength={300}
                    value={formImageUrl}
                    onChange={e => setFormImageUrl(e.target.value)}
                    placeholder="https://i.imgur.com/..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {sanitizeSafeHttpUrl(formImageUrl) ? (
                    <img
                      src={sanitizeSafeHttpUrl(formImageUrl)}
                      alt="Prévia"
                      className="h-9 w-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : null}
                </div>
              </div>

              {/* Accent Color */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Cor do Card
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {(Object.keys(ACCENT_STYLES) as SponsorAdAccent[]).map(key => {
                    const item = ACCENT_STYLES[key];
                    const selected = formAccent === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFormAccent(key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ${item.swatch}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleResetSlotToAvailable}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Liberar Espaço</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlot(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Salvar Card</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
