import React, { useEffect, useState } from 'react';
import { Eye, FileText, ImagePlus, Loader2, Save, Send, Smile, Trash2, X } from 'lucide-react';
import { createOrUpdatePost, fetchUserPosts } from '../lib/firestoreApi';
import { uploadImageFile } from '../lib/media';
import { useApp } from '../context/AppContext';
import type { Post, PostCategory } from '../types/app';
import { MediaImage } from './CommonUI';

const WRITE_CATEGORIES: PostCategory[] = [
  'Shayari',
  'Poetry',
  'Thoughts',
  'Quotes',
  'Photography',
  'Creative Posts',
];

const QUICK_EMOJIS = ['✍️', '❤️', '🌙', '✨', '🌸', '🕊️', '📖', '💭', '🙏', '🔥'];
const AUTOSAVE_KEY = 'lks_writer_autosave_v1';

export const WriteStudio: React.FC = () => {
  const {
    profile,
    editingPost,
    openEditorWithPost,
    setAuthModalOpen,
    setActiveTab,
    refreshProfile,
    showToast,
  } = useApp();

  const [category, setCategory] = useState<PostCategory>('Shayari');
  const [language, setLanguage] = useState<'hi' | 'en' | 'mixed'>('hi');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mediaIds, setMediaIds] = useState<string[]>([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [drafts, setDrafts] = useState<Post[]>([]);
  const [showDrafts, setShowDrafts] = useState(false);

  // Hydrate when editing an existing post or restoring autosave
  useEffect(() => {
    if (editingPost) {
      setCategory(editingPost.category);
      setLanguage(editingPost.language);
      setTitle(editingPost.title);
      setContent(editingPost.content);
      setMediaIds(editingPost.mediaIds || []);
    } else {
      try {
        const raw = localStorage.getItem(AUTOSAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.title) setTitle(parsed.title);
          if (parsed.content) setContent(parsed.content);
          if (parsed.category) setCategory(parsed.category);
          if (parsed.language) setLanguage(parsed.language);
        }
      } catch {
        // Ignore invalid local autosave
      }
    }
  }, [editingPost]);

  // Autosave to localStorage while writing (zero Firestore quota burn on keystrokes!)
  useEffect(() => {
    if (editingPost) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          AUTOSAVE_KEY,
          JSON.stringify({ title, content, category, language })
        );
      } catch {
        // Ignore storage errors
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [title, content, category, language, editingPost]);

  const loadDrafts = async () => {
    if (!profile) return;
    try {
      const mine = await fetchUserPosts(profile.uid, true);
      setDrafts(mine.filter((p) => p.isDraft));
      setShowDrafts(true);
    } catch {
      showToast('Could not load saved drafts.', 'error');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (mediaIds.length + files.length > 6) {
      showToast('Maximum 6 photographs per post.', 'error');
      return;
    }
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const ref = await uploadImageFile(file, profile.uid, 1200);
        uploaded.push(ref);
      }
      setMediaIds((prev) => [...prev, ...uploaded]);
      showToast('Photo(s) added!', 'success');
    } catch {
      showToast('Failed to process photo upload.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handlePublish = async (asDraft: boolean) => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    if (!title.trim() && !content.trim() && mediaIds.length === 0) {
      showToast('Write a Shayari, poem, thought, or add a photo first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await createOrUpdatePost(profile, {
        postId: editingPost?.id,
        category,
        title,
        content,
        language,
        mediaIds,
        isDraft: asDraft,
        isNotice: false,
        wasDraftBefore: editingPost?.isDraft,
      });

      if (!editingPost) {
        localStorage.removeItem(AUTOSAVE_KEY);
      }
      await refreshProfile();
      showToast(
        asDraft
          ? 'Saved to your private drafts!'
          : editingPost
            ? 'Writing updated!'
            : 'Published to Lafzon Ka Safar!',
        'success'
      );
      setTitle('');
      setContent('');
      setMediaIds([]);
      openEditorWithPost(null);
      setActiveTab(asDraft ? 'profile' : 'home');
    } catch {
      showToast('Could not save your writing. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const lineCount = content ? content.split('\n').length : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0C1B3A] dark:text-white font-literary">
            {editingPost ? 'Edit Your Writing' : 'Writing & Photo Studio'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Write unlimited-length Shayari, Poems, Thoughts, Stories, or pair verses with Photographs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {profile && (
            <button
              onClick={loadDrafts}
              className="px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 inline-flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              My Drafts
            </button>
          )}
          <button
            onClick={() => setPreviewMode((p) => !p)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              previewMode
                ? 'bg-[#0A3EC2] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Eye className="w-4 h-4" />
            {previewMode ? 'Back to Editor' : 'Preview'}
          </button>
        </div>
      </div>

      {/* Category & Language Controls */}
      <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {WRITE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-[#0A3EC2] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {([
              { id: 'hi', label: 'हिंदी' },
              { id: 'en', label: 'English' },
              { id: 'mixed', label: 'Hinglish' },
            ] as const).map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => setLanguage(lang.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  language === lang.id
                    ? 'bg-white dark:bg-[#0F1E3E] text-[#0A3EC2] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {previewMode ? (
          <div className="rounded-2xl bg-blue-50/50 dark:bg-[#081226] border border-blue-100 dark:border-blue-900 p-6 space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {category} · Preview
            </div>
            {title && (
              <h2 className="text-xl font-bold text-[#0C1B3A] dark:text-white font-literary">
                {title}
              </h2>
            )}
            <p className="text-base text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed font-literary">
              {content || 'Your writing preview will appear here...'}
            </p>
            {mediaIds.length > 0 && (
              <div className={`grid gap-2 ${mediaIds.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {mediaIds.map((ref) => (
                  <MediaImage key={ref} src={ref} alt="Preview" className="w-full max-h-80 object-cover rounded-xl" />
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="शीर्षक या विषय लिखें · Headline or Topic (Optional)"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-[#081226] text-base font-bold text-[#0C1B3A] dark:text-white font-literary focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
            />

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={12}
              placeholder="यहाँ अपनी शायरी, कविता, विचार या कहानी लिखें... (लाइन ब्रेक और पैराग्राफ़ सुरक्षित रहेंगे)"
              className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-base text-slate-900 dark:text-slate-100 leading-relaxed font-literary focus:outline-none focus:ring-2 focus:ring-[#0A3EC2] resize-y"
            />

            {/* Emoji bar & Stats */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1 flex-wrap">
                <Smile className="w-4 h-4 mr-1 text-slate-400" />
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setContent((prev) => `${prev}${emoji}`)}
                    className="px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 text-base transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="tabular-nums">
                {wordCount} words · {lineCount} lines · Autosaved locally
              </div>
            </div>

            {/* Uploaded Photos Preview */}
            {mediaIds.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {mediaIds.map((ref, idx) => (
                  <div key={ref + idx} className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    <MediaImage src={ref} alt={`Upload ${idx + 1}`} className="w-full h-36 object-cover" />
                    <button
                      type="button"
                      onClick={() => setMediaIds((ids) => ids.filter((_, i) => i !== idx))}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-white hover:bg-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Bottom Publisher Toolbar */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            <span>{uploading ? 'Uploading...' : `Add Photos (${mediaIds.length}/6)`}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>

          <div className="flex items-center gap-2.5">
            {editingPost && (
              <button
                type="button"
                onClick={() => openEditorWithPost(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="button"
              disabled={submitting || uploading}
              onClick={() => handlePublish(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Save Draft
            </button>
            <button
              type="button"
              disabled={submitting || uploading}
              onClick={() => handlePublish(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E] transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Publishing...' : editingPost ? 'Update Post' : 'Publish'}
            </button>
          </div>
        </div>
      </div>

      {/* Drafts Modal */}
      {showDrafts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-[#0C1B3A] dark:text-white">Saved Drafts</h3>
              <button onClick={() => setShowDrafts(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            {drafts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No unpublished drafts yet.</p>
            ) : (
              drafts.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    openEditorWithPost(d);
                    setShowDrafts(false);
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-blue-100 dark:border-blue-900/60 hover:bg-blue-50/60 dark:hover:bg-blue-950/40 transition-colors"
                >
                  <div className="text-xs text-[#0A3EC2] dark:text-blue-300 font-semibold">
                    {d.category}
                  </div>
                  <div className="font-bold text-sm text-[#0C1B3A] dark:text-white mt-0.5 truncate">
                    {d.title || 'Untitled Draft'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {d.content}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
