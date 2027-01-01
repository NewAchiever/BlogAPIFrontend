import PostEditorForm from '../components/PostEditorForm';
import { useState, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import Delta from 'quill-delta';
import { useAuth } from '@/app/context/AuthContext';
interface PostFormState {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage: File | null;
  coverImageTmpPath: string;
  tags: Tag[];
  isPublished: boolean;
}

interface Tag{
  id: number;
  slug: string;
}

export interface EditorOutput {
  html: string;
  delta: Delta;
  pendingFiles: Map<string,File>;
}


export default function CreatePostPage() {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [activeSection, setActiveSection] = useState<'write' | 'media' | 'seo'>('write');
  const [isLoaded, setIsLoaded] = useState<boolean>(true);
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [postId, setPostId] = useState<string | number | null>(null);
  const [isEditorFocused, setIsEditorFocused] = useState<boolean>(false);
  const [editorData, setEditorData] = useState<EditorOutput>({
      html: '',
      delta: new Delta(),
      pendingFiles: new Map<string, File>(),
    });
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
  const {callAPI} = useAuth();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname
  );
  const isDirtyRef = useRef(false);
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


  return (
    <PostEditorForm
      formData={formData}
      editorData={editorData}
      handleSubmit={handleSubmit}
      selectedTags={selectedTags}
      setSelectedTags={setSelectedTags}
      setEditorData={setEditorData}
      isDirtyRef={isDirtyRef}
      setFormData={setFormData}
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
      isDataLoaded={isLoaded}
    />
  );
}
