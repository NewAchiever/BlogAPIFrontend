import { useState, useRef, useMemo, useEffect, type SubmitEvent } from 'react';
import ReactQuill, { Quill } from 'react-quill-new';
import type { Delta } from "quill/core";
import 'react-quill-new/dist/quill.snow.css';
import { useAuth } from '@/app/context/AuthContext';
// Type for Quill Delta (extracted from ReactQuill's value prop type)
type QuillValue = React.ComponentProps<typeof ReactQuill>['value'];

interface PostEditorProps {
  /** Pass saved Delta object or HTML string when editing an existing post */
  initialContent?: QuillValue;
  /** Endpoint to send the FormData to */
  submitUrl?: string;
  /** Optional callback after successful save */
  onSuccess?: (responseData: unknown) => void;
  onChange: (data: EditorOutput) => void;
  isDirtyRef?: React.RefObject<boolean> 
}



export interface EditorOutput {
  html: string;
  delta: Delta;
  pendingFiles: Map<string,File>;
}


export default function FullPostEditor({
  initialContent = '',
  submitUrl = '/post/createpost_2',
  onChange,
  onSuccess,
  isDirtyRef
}: PostEditorProps) {
  const { callAPI } = useAuth();  
  const [content, setContent] = useState<QuillValue>(initialContent);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  // Maps temporary "blob:http://..." URLs to their actual File objects
  const pendingFilesRef = useRef<Map<string, File>>(new Map());
  const quillRef = useRef<ReactQuill | null>(null);

    // 1. Grab Quill's built-in Image format and allow 'blob:' URLs
    const Image = Quill.import('formats/image') as any;
    const originalSanitize = Image.sanitize;

    Image.sanitize = function (url: string) {
    if (url.startsWith('blob:')) {
        return url;
    }
    return originalSanitize ? originalSanitize.call(this, url) : url;
    };

    Quill.register(Image, true);

    // Sync editor if initialContent loads asynchronously (e.g., from a fetch request)
    useEffect(() => {
        if (initialContent) {
        setContent(initialContent);
        }
    }, [initialContent]);

    // Helper to emit HTML, Delta, and active pending files up to parent
    const emitChange = () => {
        if (!quillRef.current) return;
        const quill = quillRef.current.getEditor();
        const currentHtml = quill.root.innerHTML;
        const currentDelta = quill.getContents();

        // Only include files whose blobUrl is still present in the HTML
        const activeFiles = new Map<string,File>();
        pendingFilesRef.current.forEach((file, blobUrl) => {
        if (currentHtml.includes(blobUrl)) {
            activeFiles.set(blobUrl, file);
        }
        });
        if(isDirtyRef){
            isDirtyRef.current = true;
        }
        
        onChange({
        html: currentHtml,
        delta: currentDelta,
        pendingFiles: activeFiles,
        });
    };


    // Helper to create a blob URL, track the File, and insert it into Quill
    const insertTempImage = (file: File) => {
        if (!quillRef.current) return;

        const tempBlobUrl = URL.createObjectURL(file);
        pendingFilesRef.current.set(tempBlobUrl, file);
        console.log("tempbolbURL", tempBlobUrl);
        const quill = quillRef.current.getEditor();
        const range = quill.getSelection(true);
        const index = range ? range.index : quill.getLength();

        quill.insertEmbed(index, 'image', tempBlobUrl);
        quill.setSelection(index + 1);
        emitChange();
    };

    // 1. Custom toolbar image button handler
    const imageHandler = () => {
        const input = document.createElement('input');
        input.setAttribute('type', 'file');
        input.setAttribute('accept', 'image/*');
        input.click();

        input.onchange = () => {
        const file = input.files?.[0];
        console.log(input.files);
        if (file) insertTempImage(file);
        };
    };

  // 2. Intercept pasted or dragged-and-dropped images so they don't become Base64
  useEffect(() => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;

    const root = quill.root;

    const handlePaste = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length > 0 && files[0].type.startsWith('image/')) {
        e.preventDefault();
        insertTempImage(files[0]);
      }
    };

    const handleDrop = (e: DragEvent) => {
      const files = e.dataTransfer?.files;
      if (files && files.length > 0 && files[0].type.startsWith('image/')) {
        e.preventDefault();
        e.stopPropagation();
        insertTempImage(files[0]);
      }
    };

    root.addEventListener('paste', handlePaste);
    root.addEventListener('drop', handleDrop);

    return () => {
      root.removeEventListener('paste', handlePaste);
      root.removeEventListener('drop', handleDrop);
    };
  }, []);

  

  // 3. Full Quill toolbar configuration cached with useMemo
  const modules = useMemo(
    () => ({
      toolbar: {
        container: [
          [{ font: [] }, { size: ['small', false, 'large', 'huge'] }],
          [{ header: [1, 2, 3, 4, 5, 6, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ script: 'sub' }, { script: 'super' }],
          ['blockquote', 'code-block'],
          [{ list: 'ordered' }, { list: 'bullet' }, { list: 'check' }],
          [{ indent: '-1' }, { indent: '+1' }],
          [{ direction: 'rtl' }, { align: [] }],
          ['link', 'image', 'video', 'formula'],
          ['clean'], // Remove formatting button
        ],
        handlers: {
          image: imageHandler,
        },
      },
    }),
    []
  );

  // 4. Revoke blob URLs on unmount to prevent browser memory leaks
  useEffect(() => {
    const filesMap = pendingFilesRef.current;
    return () => {
      filesMap.forEach((_, blobUrl) => URL.revokeObjectURL(blobUrl));
    };
  }, []);

  // 5. Package HTML, Delta, and active image Files on form submission
  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!quillRef.current || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const quill = quillRef.current.getEditor();
      const currentHtml = quill.root.innerHTML;
      const currentDelta = quill.getContents();

      const formData = new FormData();
      formData.append('html', currentHtml);
      formData.append('delta', JSON.stringify(currentDelta));

      // Only upload files whose blob URLs are still present in the editor
      let fileIndex = 0;
      pendingFilesRef.current.forEach((file, blobUrl) => {
        if (currentHtml.includes(blobUrl)) {
          formData.append(`images[${fileIndex}]`, file);
          formData.append(`blob_urls[${fileIndex}]`, blobUrl);
          fileIndex++;
        }
      });

      const response = await callAPI(submitUrl, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await response.json();
      onSuccess?.(data);
    } catch (error) {
      console.error('Failed to save post:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return ( 

    <ReactQuill
        ref={quillRef}
        theme="snow"
        value={content}
        onChange={ (val) => {
            setContent(val);
            emitChange();
        } }
        modules={modules}
        placeholder="Write your post..."
      />

  );
}
