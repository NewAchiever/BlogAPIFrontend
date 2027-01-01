import React, { useRef, useEffect, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { data, useBlocker, useNavigate, useParams } from 'react-router-dom';
import usePageTitle from '@/shared/hooks/usePageTitle';
import FullPostEditor, { type EditorOutput } from '../components/RichTextEditor';
import Delta from 'quill-delta';
import PostEditorForm from '../components/PostEditorForm';

// ==========================================
// TYPES & INTERFACES
// ==========================================
interface PostFormState {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  delta?: unknown;
  coverImage: File | null;
  coverImageTmpPath: string;
  tags: Tag[];
  isPublished: boolean;
}

interface Tag{
  id: number;
  slug: string;
}

// ==========================================
// COMPONENT
// ==========================================
export default function EditDraftPage() {

  const { postId } = useParams<{ postId: string }>();
  const { callAPI } = useAuth();
  const navigate = useNavigate();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname
  );
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isEditorFocused, setIsEditorFocused] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [activeSection, setActiveSection] = useState<'write' | 'media' | 'seo'>('write');
  usePageTitle('Edit Draft');
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<PostFormState>({
    title: '',
    slug: '',
    category: 'Technology',
    excerpt: '',
    content: '',
    coverImage: null,
    coverImageTmpPath: '',
    tags: [],
    isPublished: false,
  });
  const isDirtyRef = useRef(false);
  const [editorData, setEditorData] = useState<EditorOutput>({
    html: '',
    delta: new Delta(),
    pendingFiles: new Map<string, File>(),
  });

  useEffect(() => {
    const fetchDraft = async () => {
      try {
        const response = await callAPI(`/post/getdraft/${postId}`, {
          method: 'POST',
        });

        if (!response.success) {
          throw new Error('Something went wrong.');
        }

        const data: PostFormState = response.data;
        setFormData(data);
        
        setSelectedTags(data.tags);
        // Parse saved delta if returned as JSON string or object
        const parsedDelta =
          typeof data.delta === 'string'
            ? new Delta(JSON.parse(data.content))
            : data.content
            ? new Delta(data.content as any)
            : new Delta();
        
        setEditorData({
          html: data.content || '',
          delta: parsedDelta,
          pendingFiles: new Map<string, File>(),
        });
        setIsLoaded(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch draft');
        setIsLoaded(false);
      }
    };
    fetchDraft();
  }, [postId]);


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
        } else if (key !== 'delta') {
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
      console.log(selectedTags, "sdfsdf");
      blogData.append('delta', JSON.stringify(delta));
      blogData.append('tags', JSON.stringify(selectedTags));
      
      const response = await callAPI(`/post/updatedraft/${postId}`, {
        method: 'POST',
        credentials: 'include',
        body: blogData,
      });

      if (!response.success) {
        throw new Error('Something went wrong.');
      }

      setTimeout(() => {
        setIsSubmitting(false);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setIsSubmitting(false);
    }
  };
  
  return (
    <PostEditorForm 
      formData={formData}
      editorData={editorData}
      isDataLoaded={isLoaded}
      handleSubmit={handleSubmit}
      selectedTags={selectedTags}
      setSelectedTags={setSelectedTags}
      setEditorData={setEditorData}
      setFormData={setFormData}
      isDirtyRef={isDirtyRef}
      error={error}
      setError={setError}
      isSubmitting={isSubmitting}
      setIsSubmitting={setIsSubmitting}
      saveStatus={saveStatus}
      setSaveStatus={setSaveStatus}
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      showPreview={showPreview}
      setShowPreview={setShowPreview}
      isEditorFocused={isEditorFocused}
      setIsEditorFocused={setIsEditorFocused}
      blocker={blocker}
    />
  );
}
