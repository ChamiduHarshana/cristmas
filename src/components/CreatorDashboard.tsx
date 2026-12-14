import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  ImagePlus,
  MessageSquareHeart,
  Mic,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createSurprise,
  deleteSurpriseById,
  listMySurprises,
} from '../services/surpriseService';
import { SCENE_META, type SceneType, type SurpriseRecord } from '../types/surprise';
import {
  buildSurpriseShareUrl,
  buildWhatsAppShareUrl,
  compressImageFile,
} from '../utils/mediaHelpers';
import { ScenePreviewIllustration } from './ScenePreviewIllustration';
import { VoiceRecorder } from './VoiceRecorder';

export type DashboardTab = 'create' | 'list';
type CreatorInputTab = 'wish' | 'voice' | 'photo' | 'secret';

interface CreatorDashboardProps {
  activeSection: DashboardTab;
  onChangeSection: (section: DashboardTab) => void;
  initialReplyTo?: string | null;
  initialReplyFrom?: string | null;
  onOpenSurprise: (surpriseId: string) => void;
}

const SCENE_OPTIONS: SceneType[] = ['tree', 'gift', 'snowglobe'];

export const CreatorDashboard: React.FC<CreatorDashboardProps> = ({
  activeSection,
  onChangeSection,
  initialReplyTo,
  initialReplyFrom,
  onOpenSurprise,
}) => {
  const { user } = useAuth();

  const [senderName, setSenderName] = useState(
    initialReplyFrom || user?.displayName || '',
  );
  const [recipientName, setRecipientName] = useState(initialReplyTo || '');
  const [sceneType, setSceneType] = useState<SceneType>('tree');
  const [activeInputTab, setActiveInputTab] = useState<CreatorInputTab>('wish');

  const [wishMessage, setWishMessage] = useState('');
  const [secretNote, setSecretNote] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdSurprise, setCreatedSurprise] = useState<SurpriseRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [mySurprises, setMySurprises] = useState<SurpriseRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialReplyFrom) {
      setSenderName(initialReplyFrom);
    } else if (user?.displayName && !senderName) {
      setSenderName(user.displayName);
    }
  }, [user?.displayName, initialReplyFrom, senderName]);

  useEffect(() => {
    if (initialReplyTo) {
      setRecipientName(initialReplyTo);
      onChangeSection('create');
    }
  }, [initialReplyTo, onChangeSection]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoadingList(true);
    setListError(null);
    listMySurprises(user.uid, user.isDemo)
      .then((items) => {
        if (!cancelled) setMySurprises(items);
      })
      .catch((err) => {
        if (!cancelled) {
          setListError(err instanceof Error ? err.message : 'Unable to load sent surprises.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) return null;

  const processPhotoFile = async (file: File) => {
    setFormError(null);
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      setPhotoUrl(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to compress photo.');
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processPhotoFile(file);
  };

  const handlePhotoDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await processPhotoFile(file);
    }
  };

  const handleCopyLink = async (id: string) => {
    const url = buildSurpriseShareUrl(id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
    } catch {
      setFormError(`Share link: ${url}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!senderName.trim()) {
      setFormError('Please enter your Sender Name.');
      return;
    }
    if (!recipientName.trim()) {
      setFormError('Please enter the Recipient Name.');
      return;
    }
    if (!wishMessage.trim()) {
      setActiveInputTab('wish');
      setFormError('Please write a festive wish or love note in the Wish tab.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSurprise(
        user.uid,
        {
          senderName,
          recipientName,
          sceneType,
          wishMessage,
          secretNote: secretNote.trim() || undefined,
          photoUrl,
          audioUrl,
        },
        user.isDemo,
      );
      setCreatedSurprise(created);
      setMySurprises((prev) => [created, ...prev]);
      setRecipientName('');
      setWishMessage('');
      setSecretNote('');
      setPhotoUrl(undefined);
      setAudioUrl(undefined);
      setActiveInputTab('wish');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not save surprise. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteSurpriseById(id, user.isDemo);
      setMySurprises((prev) => prev.filter((item) => item.id !== id));
      if (createdSurprise?.id === id) setCreatedSurprise(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Could not delete surprise.');
    } finally {
      setDeletingId(null);
    }
  };

  const inputTabs: {
    id: CreatorInputTab;
    label: string;
    icon: React.ReactNode;
    filled: boolean;
  }[] = [
    {
      id: 'wish',
      label: 'Wish Note',
      icon: <MessageSquareHeart className="w-3.5 h-3.5" />,
      filled: wishMessage.trim().length > 0,
    },
    {
      id: 'voice',
      label: 'Voice Note',
      icon: <Mic className="w-3.5 h-3.5" />,
      filled: Boolean(audioUrl),
    },
    {
      id: 'photo',
      label: 'Photo Memory',
      icon: <ImagePlus className="w-3.5 h-3.5" />,
      filled: Boolean(photoUrl),
    },
    {
      id: 'secret',
      label: 'Secret Gift',
      icon: <Gift className="w-3.5 h-3.5" />,
      filled: secretNote.trim().length > 0,
    },
  ];

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-8 pt-24 pb-16">
      {/* Page Title & Mode Switch */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            {user.isDemo
              ? 'Local Demo Studio · Saved in Browser'
              : 'Creator Studio · Synced to Firebase'}
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
            {activeSection === 'list' ? 'My Sent Surprises' : 'Craft a 3D Christmas Surprise'}
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full glass-panel-soft self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onChangeSection('create')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeSection === 'create'
                ? 'bg-[#D4AF37] text-[#070b0a] font-semibold'
                : 'text-[#9FB0A9] hover:text-[#F4F1EA]'
            }`}
          >
            Create New
          </button>
          <button
            type="button"
            onClick={() => onChangeSection('list')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              activeSection === 'list'
                ? 'bg-[#D4AF37] text-[#070b0a] font-semibold'
                : 'text-[#9FB0A9] hover:text-[#F4F1EA]'
            }`}
          >
            My Sent ({mySurprises.length})
          </button>
        </div>
      </div>

      {/* Share Panel immediately shown after publishing a surprise */}
      {createdSurprise && (
        <section className="mb-8 rounded-3xl glass-panel p-6 sm:p-7 border border-[#D4AF37]/35">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#D4AF37]">
                Published · Permanent Share Link Ready
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
                {SCENE_META[createdSurprise.sceneType].title} for {createdSurprise.recipientName}
              </h2>
              <p className="mt-1.5 font-mono-code text-xs text-[#9FB0A9] break-all">
                {buildSurpriseShareUrl(createdSurprise.id)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyLink(createdSurprise.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#D4AF37] text-[#070b0a] text-xs sm:text-sm font-semibold hover:bg-[#E5C453] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedId === createdSurprise.id ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <a
                href={buildWhatsAppShareUrl(
                  createdSurprise.id,
                  createdSurprise.recipientName,
                  createdSurprise.senderName,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 border border-white/10 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-[#D4AF37]" />
                <span>Share via WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => onOpenSurprise(createdSurprise.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#8F1626] text-xs sm:text-sm font-semibold text-[#F4F1EA] hover:bg-[#A81C2E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Surprise</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Responsive Grid (Create Studio + My Sent List) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Creator Glass Form */}
        <section
          className={`lg:col-span-7 rounded-3xl glass-panel p-6 sm:p-8 ${
            activeSection === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
            {/* Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="senderName"
                  className="block text-xs font-medium text-[#9FB0A9] mb-1.5"
                >
                  From (Sender Name)
                </label>
                <input
                  id="senderName"
                  type="text"
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl bg-black/35 border border-white/10 px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9FB0A9]/50 focus:outline-none focus:border-[#D4AF37]/70"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="recipientName"
                  className="block text-xs font-medium text-[#9FB0A9] mb-1.5"
                >
                  To (Recipient Name)
                </label>
                <input
                  id="recipientName"
                  type="text"
                  maxLength={80}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Who is this surprise for?"
                  className="w-full rounded-xl bg-black/35 border border-white/10 px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9FB0A9]/50 focus:outline-none focus:border-[#D4AF37]/70"
                  required
                />
              </div>
            </div>

            {/* 3D Scene Style Selector */}
            <div>
              <span className="block text-xs font-medium text-[#9FB0A9] mb-2.5">
                3D &amp; Camera AR Scene Style
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SCENE_OPTIONS.map((optionId) => {
                  const meta = SCENE_META[optionId];
                  const active = sceneType === optionId;
                  return (
                    <button
                      key={optionId}
                      type="button"
                      onClick={() => setSceneType(optionId)}
                      className={`flex flex-col items-start text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-white/10 border-[#D4AF37]/80'
                          : 'bg-black/25 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <ScenePreviewIllustration sceneType={optionId} />
                      <h3 className="mt-3 text-sm font-semibold text-[#F4F1EA]">
                        {meta.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#9FB0A9] leading-snug">
                        {meta.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Tabbed Inputs */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-black/35 border border-white/10">
                {inputTabs.map((tab) => {
                  const isActive = activeInputTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveInputTab(tab.id)}
                      className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-white/12 text-[#F4F1EA] border border-white/15'
                          : 'text-[#9FB0A9] hover:text-[#F4F1EA] border border-transparent'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                      {tab.filled && <Check className="w-3 h-3 text-[#D4AF37]" />}
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Wish / Love Note */}
              {activeInputTab === 'wish' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="wishMessage" className="text-xs font-medium text-[#9FB0A9]">
                      Festive Wish / Love Note
                    </label>
                    <span className="text-xs text-[#9FB0A9] tabular-nums">
                      {wishMessage.length}/1500
                    </span>
                  </div>
                  <textarea
                    id="wishMessage"
                    rows={5}
                    maxLength={1500}
                    value={wishMessage}
                    onChange={(e) => setWishMessage(e.target.value)}
                    placeholder="Write a warm Christmas message, personal memory, or holiday blessing..."
                    className="w-full rounded-2xl bg-black/35 border border-white/10 px-4 py-3 text-sm text-[#F4F1EA] placeholder:text-[#9FB0A9]/50 focus:outline-none focus:border-[#D4AF37]/70"
                    required
                  />
                </div>
              )}

              {/* Tab 2: Voice Note */}
              {activeInputTab === 'voice' && (
                <div className="rounded-2xl bg-black/25 border border-white/10 p-4 sm:p-5 space-y-2">
                  <p className="text-xs font-medium text-[#9FB0A9]">
                    Record a personal voice wish (live waveform) or upload an audio clip
                  </p>
                  <VoiceRecorder audioUrl={audioUrl} onChange={setAudioUrl} />
                </div>
              )}

              {/* Tab 3: Photo Memory (Drag & Drop + Auto-Compression) */}
              {activeInputTab === 'photo' && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingPhoto(true);
                  }}
                  onDragLeave={() => setIsDraggingPhoto(false)}
                  onDrop={(e) => void handlePhotoDrop(e)}
                  className={`rounded-2xl border border-dashed p-5 transition-colors ${
                    isDraggingPhoto
                      ? 'bg-[#D4AF37]/10 border-[#D4AF37]'
                      : 'bg-black/25 border-white/15'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-medium text-[#F4F1EA]">
                        Drag &amp; drop a photo here, or choose from device
                      </p>
                      <p className="text-xs text-[#9FB0A9] mt-0.5">
                        Automatically resized and compressed for fast mobile loading
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={compressingPhoto}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 border border-white/10 text-xs font-medium text-[#F4F1EA] hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ImagePlus className="w-4 h-4 text-[#D4AF37]" />
                      <span>
                        {compressingPhoto
                          ? 'Compressing...'
                          : photoUrl
                            ? 'Replace Photo'
                            : 'Choose Photo'}
                      </span>
                    </button>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePhotoUpload(e)}
                      className="hidden"
                    />
                  </div>

                  {photoUrl && (
                    <div className="mt-4 relative inline-block">
                      <img
                        src={photoUrl}
                        alt="Uploaded festive memory"
                        referrerPolicy="no-referrer"
                        className="h-32 w-44 object-cover rounded-xl border border-white/15"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoUrl(undefined)}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#8F1626] text-white flex items-center justify-center border border-white/20 cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Gift / Secret Note */}
              {activeInputTab === 'secret' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="secretNote" className="text-xs font-medium text-[#9FB0A9]">
                      Optional Gift Code or Secret Note (One-Tap Copyable)
                    </label>
                    <span className="text-xs text-[#9FB0A9] tabular-nums">
                      {secretNote.length}/500
                    </span>
                  </div>
                  <input
                    id="secretNote"
                    type="text"
                    maxLength={500}
                    value={secretNote}
                    onChange={(e) => setSecretNote(e.target.value)}
                    placeholder="e.g. Coffee treat code, dinner reservation time, or secret clue"
                    className="w-full rounded-xl bg-black/35 border border-white/10 px-4 py-3 text-sm text-[#F4F1EA] placeholder:text-[#9FB0A9]/50 focus:outline-none focus:border-[#D4AF37]/70"
                  />
                </div>
              )}
            </div>

            {formError && (
              <p className="text-sm text-[#F2A3A3] bg-[#8F1626]/25 border border-[#8F1626]/60 rounded-xl px-4 py-2.5">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || compressingPhoto}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#D4AF37] text-[#070b0a] font-semibold text-sm sm:text-base hover:bg-[#E5C453] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Publishing Surprise...' : 'Create 3D AR Surprise'}</span>
            </button>
          </form>
        </section>

        {/* My Sent Surprises Minimal Glass List */}
        <section
          className={`lg:col-span-5 rounded-3xl glass-panel p-6 sm:p-8 ${
            activeSection === 'create' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              My Sent Surprises
            </h2>
            <span className="text-xs text-[#9FB0A9] tabular-nums">
              {mySurprises.length} saved
            </span>
          </div>

          {listError && (
            <p className="mt-4 text-xs text-[#F2A3A3] bg-[#8F1626]/25 border border-[#8F1626]/50 rounded-xl p-3">
              {listError}
            </p>
          )}

          {loadingList ? (
            <div className="py-12 text-center text-sm text-[#9FB0A9]">
              Loading your sent surprises...
            </div>
          ) : mySurprises.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[#F4F1EA]">
                No surprises sent yet
              </p>
              <p className="text-xs text-[#9FB0A9] max-w-xs mx-auto">
                Publish your first 3D Christmas AR surprise to generate a permanent share link.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3.5">
              {mySurprises.map((item) => {
                const formattedDate = new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                const isConfirmingDelete = confirmDeleteId === item.id;

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-3"
                  >
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#F4F1EA] truncate">
                        For {item.recipientName}
                      </h3>
                      <p className="text-xs text-[#9FB0A9] mt-0.5">
                        {SCENE_META[item.sceneType].title} · {formattedDate}
                      </p>
                    </div>

                    <p className="text-xs text-[#9FB0A9] line-clamp-2 leading-relaxed">
                      {item.wishMessage}
                    </p>

                    <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSurprise(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#070b0a] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyLink(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/30 border border-white/10 text-xs font-medium text-[#F4F1EA] hover:border-white/25 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      {isConfirmingDelete ? (
                        <div className="ml-auto flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            className="px-3 py-1.5 rounded-full bg-[#8F1626] text-xs font-semibold text-white hover:bg-[#A81C2E] transition-colors cursor-pointer"
                          >
                            {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-full bg-white/5 text-xs text-[#9FB0A9] hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs text-[#9FB0A9] hover:text-[#F2A3A3] hover:bg-[#8F1626]/20 transition-colors cursor-pointer"
                          title="Delete surprise"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
