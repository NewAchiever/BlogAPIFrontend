import React, { useRef, useEffect, useState } from 'react';
import { API_BASE_URL } from '@/config/api';
import { useAuth } from '@/app/context/AuthContext';
import { useNavigate, useBlocker } from 'react-router-dom';
import usePageTitle from '@/shared/hooks/usePageTitle';
import FullPostEditor from '../components/RichTextEditor';
import { type EditorOutput } from '../components/RichTextEditor';
import Delta from 'quill-delta';

// ==========================================
// TYPES & INTERFACES
// ==========================================
interface PostFormState {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage: File | null;
  coverImageTmpPath: string;
  tags: string;
  isPublished: boolean;
}
interface Tag{
  id: number;
  slug: string;
}

// ==========================================
// COMPONENT
// ==========================================
export default function CreatePostPage() {
  const { callAPI } = useAuth();
  const navigate = useNavigate();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname
  );

  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<PostFormState>({
    title: '',
    slug: '',
    category: 'Technology',
    excerpt: '',
    content: '',
    coverImage: null,
    coverImageTmpPath: '',
    tags: '',
    isPublished: false,
  });

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [postId, setPostId] = useState<string | number | null>(null);
  const [editorData, setEditorData] = useState<EditorOutput>({
    html: '',
    delta: new Delta(),
    pendingFiles: new Map<string, File>(),
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Modular Navigation & Preview Toggle State
  const [activeSection, setActiveSection] = useState<'write' | 'media' | 'seo'>('write');
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [isEditorFocused, setIsEditorFocused] = useState<boolean>(false);

  // Only unfocus when clicking/tabbing completely outside the editor container
  const handleEditorBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsEditorFocused(false);
    }
  };
  const editorWrapperRef = useRef<HTMLDivElement>(null);

  const handleEditorFocus = () => {
    syncViewportBounds();
    setIsEditorFocused(true);
    // Wait 1 frame for sticky layout classes to apply, then snap right underneath the navbar
    requestAnimationFrame(() => {
      editorWrapperRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };
  const headerRef = useRef<HTMLElement>(null);
  const [navbarHeight, setNavbarHeight] = useState<number>(60);

  useEffect(() => {
    const updateHeight = () => {
      if (headerRef.current) {
        setNavbarHeight(headerRef.current.offsetHeight);
      }
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  const [topOffset, setTopOffset] = useState<number>(60);

  const syncViewportBounds = () => {
    if (headerRef.current) {
      // Measures the exact pixel where the bottom edge of your 3-pill bar sits on screen
      const rect = headerRef.current.getBoundingClientRect();
      setTopOffset(Math.max(0, Math.round(rect.bottom)));
    }
  };

  useEffect(() => {
    syncViewportBounds();
    window.addEventListener('resize', syncViewportBounds);
    window.addEventListener('scroll', syncViewportBounds, { passive: true });
    return () => {
      window.removeEventListener('resize', syncViewportBounds);
      window.removeEventListener('scroll', syncViewportBounds);
    };
  }, []);

  const [tagSearch, setTagSearch] = useState("");
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const searchTags = async (search: string) => {
      try {
          const response = await callAPI<Tag[]>(
              `/tags/search/${encodeURIComponent(search)}`, {
                method: 'GET'
              }
          );
          if (response.success && response.data) {
              
              setAvailableTags(response.data);
          }
      } catch (error) {
          console.error("Error searching tags:", error);
      }
  };
  const handleTagSearch = (value: string) => {
      setTagSearch(value);

      if (!value.trim()) {
          setAvailableTags([]);
      }
  };
  const handleSelectTag = (tag: Tag) => {
    setSelectedTags((prev) => {
        if (prev.some((item) => item.id === tag.id)) {
            return prev;
        }

          return [...prev, tag];
      });

      setTagSearch("");
      setAvailableTags([]);
  };

  const handleRemoveTag = (tagId: number) => {
      setSelectedTags((prev) =>
          prev.filter((tag) => tag.id !== tagId)
      );
  };
  useEffect(() => {
    const search = tagSearch.trim();

    if (!search) return;

    const timeoutId = setTimeout(() => {
        searchTags(search);
    }, 300);

    return () => clearTimeout(timeoutId);
}, [tagSearch]);

  const writeRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLElement>(null);
  const seoRef = useRef<HTMLElement>(null);
  const isDirtyRef = useRef(false);

  usePageTitle('Create Post');

  const scrollToSection = (
    section: 'write' | 'media' | 'seo',
    ref: React.RefObject<HTMLElement | null>
  ) => {
    setActiveSection(section);
    setShowPreview(false);
    setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 10);
  };

  useEffect(() => {
    if (blocker.state === 'blocked') {
      const confirmLeave = window.confirm(
        'Are you sure you want to leave this post? Any unsaved changes will be lost.'
      );

      if (confirmLeave) {
        blocker.proceed();
      } else {
        blocker.reset();
      }
    }
  }, [blocker]);

  // Helper function to turn strings into clean SEO-friendly URLs
  const generateSlug = (text: string): string => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  };

  // Reusable save function for Auto-Save (draft)
  const savePost = async (status: 'draft' | 'published') => {
    setSaveStatus('saving');

    try {
      const payload = new FormData();
      if (postId) payload.append('post_id', String(postId));
      payload.append('html', editorData.html);
      payload.append('delta', JSON.stringify(editorData.delta));

      let idx = 0;
      editorData.pendingFiles.forEach((file, blobUrl) => {
        payload.append(`images[${idx}]`, file);
        payload.append(`blob_urls[${idx}]`, blobUrl);
        idx++;
      });

      const response = await callAPI('/post/autosavedraft', {
        method: 'POST',
        body: payload,
      });

      const data = await response.data;

      if (data.postId && !postId) {
        setPostId(data.postId);
      }

      setSaveStatus('saved');
    } catch (err) {
      console.error('Save failed:', err);
      setSaveStatus('error');
    }
  };

  // 20-Second Debounced Auto-Save Effect
  useEffect(() => {
    if (!isDirtyRef.current) return;

    const timer = setTimeout(() => {
      //savePost('draft');
    }, 20000000000000);

    return () => clearTimeout(timer);
  }, [editorData]);

  // Unified change handler for text inputs, select options, and checkboxes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    isDirtyRef.current = true;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => {
        const updated = { ...prev, [name]: value };
        if (name === 'title') {
          updated.slug = generateSlug(value);
        }
        return updated;
      });
    }
    if (name === 'tagSearch') {
        setTagSearch(value);

        if (!value.trim()) {
            setAvailableTags([]);
        }
    }
  };


  // Convert raw local file uploads into accessible DOM browser URLs
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    isDirtyRef.current = true;
    const file = e.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setFormData((prev) => ({ ...prev, coverImage: file, coverImageTmpPath: imageUrl }));
    }
  };

  const clearCoverImage = () => {
    isDirtyRef.current = true;
    setFormData((prev) => ({ ...prev, coverImage: null, coverImageTmpPath: '' }));
  };

  // Form Submit handling
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const blogData = new FormData(e.currentTarget);

      Object.entries(formData).forEach(([key, value]) => {
        if (value instanceof File) {
          blogData.set(key, value);
        } else if (typeof value === 'boolean') {
          blogData.set(key, value ? '1' : '0');
        } else {
          blogData.set(key, String(value));
        }
      });

      const delta = structuredClone(editorData.delta);

      for (const op of delta?.ops ?? []) {
        if (
          typeof op.insert === 'object' &&
          op.insert !== null &&
          'image' in op.insert &&
          typeof op.insert.image === 'string' &&
          op.insert.image.startsWith('blob:')
        ) {
          const blobUrl = op.insert.image;
          const file = editorData.pendingFiles.get(blobUrl);

          if (!file) {
            throw new Error('Image file not found');
          }
          const extension = file.name.split('.').pop();
          const imageId = crypto.randomUUID();
          const newFileName = `${imageId}.${extension}`;

          op.insert.image = newFileName;
          blogData.append(imageId, file, newFileName);
        }
      }

      blogData.append('delta', JSON.stringify(delta));
      blogData.append('tags', JSON.stringify(selectedTags));
      const response = await callAPI('/post/createpostnew', {
        method: 'POST',
        body: blogData,
      });

      if (!response.success) {
        throw new Error('Something went wrong.');
      }

      isDirtyRef.current = false;
      setTimeout(() => {
        setIsSubmitting(false);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      {/* Sticky Top Action & Clickable Scroll Navigation Bar */}
      <header ref={headerRef} className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Clickable Jump-Scroll Pills */}
          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs sm:text-sm overflow-x-auto">
            <button
              type="button"
              onClick={() => scrollToSection('write', writeRef)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeSection === 'write' && !showPreview
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeSection === 'write' && !showPreview && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              )}
              1. Write Post
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('media', mediaRef)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeSection === 'media' && !showPreview
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeSection === 'media' && !showPreview && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              )}
              2. Cover &amp; Status
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('seo', seoRef)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeSection === 'seo' && !showPreview
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeSection === 'seo' && !showPreview && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              )}
              3. SEO &amp; Tags
            </button>
          </nav>

          {/* Right: Auto-Save Indicator, Preview Toggle, Cancel & Submit */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {saveStatus !== 'idle' && (
              <span className="hidden md:inline text-xs text-slate-400">
                {saveStatus === 'saving' && 'Saving draft...'}
                {saveStatus === 'saved' && 'All changes saved'}
                {saveStatus === 'error' && (
                  <span className="text-rose-600">Auto-save failed</span>
                )}
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors ${
                showPreview
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {showPreview ? 'Back to Editor' : 'Preview'}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>

            <button
              form="create-post-form"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 rounded-lg shadow-xs hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-600 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? 'Saving...' : formData.isPublished ? 'Publish Post' : 'Save Draft'}
            </button>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-xs font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Live Feed Card Preview Mode (Shown when Preview is active) */}
        {showPreview && (
          <div className="max-w-2xl mx-auto py-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Live Feed Card Preview
              </h2>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="text-xs font-medium text-emerald-700 hover:underline"
              >
                ← Return to writing
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-200">
              {formData.coverImage ? (
                <img
                  src={formData.coverImageTmpPath || undefined}
                  crossOrigin="use-credentials"
                  alt="Cover preview card mockup"
                  className="w-full h-56 object-cover"
                />
              ) : (
                <div className="w-full h-48 bg-slate-100 border-b border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-1">
                  <svg
                    className="w-8 h-8 opacity-60"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375 0 11-.75 0 .375 0 01.75 0z"
                    />
                  </svg>
                  <span className="text-xs">No cover image uploaded</span>
                </div>
              )}

              <div className="p-6">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 mb-3">
                  {formData.category}
                </span>

                <h3 className="text-xl font-bold text-slate-900 mb-2 break-words leading-tight">
                  {formData.title || <span className="text-slate-300 italic">Untitled Blog Entry</span>}
                </h3>

                <p className="text-slate-600 text-sm mb-4 line-clamp-3 break-words">
                  {formData.excerpt || (
                    <span className="text-slate-300 italic">
                      Your short description or post summary text snippet preview shows up right here...
                    </span>
                  )}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-5">
                  {formData.tags ? (
                    formData.tags.split(',').map(
                      (tag, idx) =>
                        tag.trim() !== '' && (
                          <span
                            key={idx}
                            className="text-xs bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-600 font-medium"
                          >
                            #{tag.trim()}
                          </span>
                        )
                    )
                  ) : (
                    <span className="text-xs text-slate-300 italic">No custom tags added</span>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-700 flex items-center justify-center text-white font-bold text-[10px]">
                      A
                    </div>
                    <span>Author Profile</span>
                  </div>
                  <span
                    className={`font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded ${
                      formData.isPublished
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {formData.isPublished ? '● Ready to Publish' : '○ Draft'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modular Two-Column Writing Studio (Kept mounted via `hidden` so Quill never loses state) */}
        <div className={showPreview ? 'hidden' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'}>
          {/* MODULE 1: Coupled Post Title + Expansive Main Editor (8 Columns) */}
          <section
            ref={writeRef}
             className="lg:col-span-8 lg:relative bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-8 flex flex-col scroll-mt-20"
          >
            <form id="create-post-form" onSubmit={handleSubmit} className={`flex-1 flex flex-col ${
                                                                            isEditorFocused ? 'min-h-0' : 'lg:absolute lg:inset-0 lg:p-8'
                                                                          }`}>
              <label
                htmlFor="title"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5"
              >
                Post Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Understanding Tailwind Custom Layout Systems"
                className="w-full text-2xl sm:text-3xl font-bold text-slate-900 placeholder:text-slate-300 border-b border-slate-100 pb-4 mb-5 focus:border-emerald-600 focus:outline-none transition-colors"
              />

              {/* Expansive Rich-Text Editor */}
              <div  
                    ref={editorWrapperRef}
                    onFocusCapture={handleEditorFocus}
                    onBlurCapture={handleEditorBlur}
                    style={
                      isEditorFocused
                        ? {
                            top: `${topOffset}px`,
                            height: `calc(100dvh - ${topOffset}px)`,
                            maxHeight: `calc(100dvh - ${topOffset}px)`,
                            scrollMarginTop: `${topOffset}px`,
                          }
                        : undefined
                    }
                    className={`flex-1 min-h-0 flex flex-col bg-white overflow-hidden rounded-xl transition-all duration-150
    [&>div]:flex-1 [&>div]:min-h-0 [&>div]:flex [&>div]:flex-col
    [&_.quill]:flex-1 [&_.quill]:min-h-0 [&_.quill]:flex [&_.quill]:flex-col
    [&_.ql-toolbar]:rounded-t-xl [&_.ql-toolbar]:border-slate-200 [&_.ql-toolbar]:bg-slate-50/70
    [&_.ql-container]:flex-1 [&_.ql-container]:min-h-0 [&_.ql-container]:rounded-b-xl [&_.ql-container]:border-slate-200
    [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-auto [&_.ql-editor]:overscroll-contain [&_.ql-editor]:min-h-0 [&_.ql-editor]:pb-8
    ${isEditorFocused ? 'sticky z-20 ring-2 ring-emerald-500/20' : ''}`}>
                <FullPostEditor onChange={setEditorData} isDirtyRef={isDirtyRef} />
              </div>
            </form>
          </section>

          {/* RIGHT SIDEBAR: Coupled Secondary Input Modules (4 Columns) */}
          <aside className="lg:col-span-4 flex flex-col justify-between gap-6">
            {/* MODULE 2: Coupled Cover Image + Publish Status */}
            <section
              ref={mediaRef}
              className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 space-y-5 scroll-mt-20"
            >
              <div>
                <h2 className="text-sm font-semibold text-slate-900 mb-3">Cover &amp; Status</h2>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Cover Image</label>

                {formData.coverImage ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={formData.coverImageTmpPath || undefined}
                      crossOrigin="use-credentials"
                      alt="Uploaded form banner"
                      className="w-full h-44 object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearCoverImage}
                      className="absolute top-2 right-2 bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded-lg text-xs font-medium transition-colors shadow"
                      title="Remove Cover Image"
                    >
                      ✕ Remove
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="file-upload"
                    className="flex flex-col items-center justify-center px-5 py-6 border-2 border-slate-200 border-dashed rounded-xl hover:border-emerald-500 hover:bg-emerald-50/30 transition-colors bg-slate-50/60 cursor-pointer text-center"
                  >
                    <svg
                      className="h-9 w-9 text-slate-400 mb-2"
                      stroke="currentColor"
                      fill="none"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <path
                        d="M28 8H12a4 4 0 00-4 4v20a4 4 0 004 4h16a4 4 0 004-4V12a4 4 0 00-4-4z"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M14 26l7-7 7 7M34 38l-4-4-4 4"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-sm font-medium text-emerald-700">Upload a cover photo</span>
                    <span className="text-xs text-slate-400 mt-0.5">PNG, JPG, GIF up to 10MB</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {/* Coupled Publish Immediately Checkbox */}
              <div className="flex items-start border-t border-slate-100 pt-4">
                <div className="flex items-center h-5">
                  <input
                    form="create-post-form"
                    id="isPublished"
                    name="isPublished"
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-700 border-slate-300 rounded focus:ring-emerald-600 cursor-pointer"
                  />
                </div>
                <div className="ml-3 text-xs">
                  <label
                    htmlFor="isPublished"
                    className="text-sm font-medium text-slate-800 cursor-pointer select-none"
                  >
                    Publish immediately
                  </label>
                  <p className="text-slate-500 mt-0.5 leading-relaxed">
                    If left unchecked, this post will default straight into your secure drafts folder.
                  </p>
                </div>
              </div>
            </section>

            {/* MODULE 3: Coupled SEO & Discovery (Slug + Category + Excerpt + Tags) */}
            <section
              ref={seoRef}
              className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 space-y-4 scroll-mt-20"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 className="text-sm font-semibold text-slate-900">Post Details &amp; SEO</h2>
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  SEO Sync On
                </span>
              </div>

              {/* URL Slug */}
              <div>
                <label htmlFor="slug" className="block text-xs font-medium text-slate-600 mb-1">
                  URL Slug
                </label>
                <input
                  form="create-post-form"
                  type="text"
                  id="slug"
                  name="slug"
                  value={formData.slug}
                  onChange={handleInputChange}
                  placeholder="auto-generated-slug"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 text-xs font-mono"
                />
              </div>

              {/* Category */}
              <div>
                <label htmlFor="category" className="block text-xs font-medium text-slate-600 mb-1">
                  Category
                </label>
                <select
                  form="create-post-form"
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 text-sm"
                >
                  <option value="Technology">Technology</option>
                  <option value="Design">Design</option>
                  <option value="Lifestyle">Lifestyle</option>
                  <option value="Business">Business</option>
                </select>
              </div>

              {/* Short Excerpt with Counter */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="excerpt" className="text-xs font-medium text-slate-600">
                    Short Excerpt
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {formData.excerpt.length}/160 characters
                  </span>
                </div>
                <textarea
                  form="create-post-form"
                  id="excerpt"
                  name="excerpt"
                  rows={3}
                  maxLength={160}
                  value={formData.excerpt}
                  onChange={handleInputChange}
                  placeholder="Provide a brief summary for card decks and SEO modules..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 text-sm resize-none"
                />
              </div>

              {/* Tags */}
              <div>
                <label htmlFor="tags" className="block text-xs font-medium text-slate-600 mb-1">
                  Tags (Comma-separated)
                </label>
                <div className='flex flex-row flex-wrap gap-1 m-2'>
                      {selectedTags.map((tag) => (
                          <div 
                            className='bg-gray-100 hover:bg-gray-300 rounded-sm px-2 py-1 text-gray-600 flex flex-row items-center gap-1'
                            key={tag.id}>
                              <span className=''>{tag.slug}</span>

                              <button
                                  type="button"
                                  onClick={() => handleRemoveTag(tag.id)}
                                  className='text-lg'
                              >
                                  ×
                              </button>
                          </div>
                      ))}
                  </div>
                <input
                  form="create-post-form"
                  type="text"
                  id="tags"
                  name="tagSearch"
                  value={tagSearch}
                  onChange={handleInputChange}
                  placeholder="react, tailwind, programming"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 text-sm"
                />
                {availableTags.length > 0 && (
                      <div className='flex flex-col w-full border border-1 rounded-xl border-slate-100'>
                          {availableTags.map((tag) => (
                              <button
                                  type="button"
                                  key={tag.id}
                                  onClick={() => handleSelectTag(tag)}
                                  className='p-1 hover:bg-gray-100'
                              >
                                  {tag.slug}
                              </button>
                          ))}
                      </div>
                  )}

                  
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
