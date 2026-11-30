import { useEffect, useRef, useState, type DragEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImageIcon, Images, Loader2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { MediaLibraryDialog } from '@/components/common/MediaLibraryDialog';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/api';
import { mediaApi } from '@/lib/resources';
import { cn } from '@/lib/utils';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

interface ImageUploadProps {
  id?: string;
  value: string;
  onChange: (url: string) => void;
  alt?: string;
  aspect?: 'video' | 'square';
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

/**
 * Drag-and-drop or click-to-select image picker with a local preview before
 * upload, progress feedback and a media library for re-using images.
 */
export function ImageUpload({ id, value, onChange, alt = '', aspect = 'video', ...aria }: ImageUploadProps) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const handleFile = async (file: File) => {
    if (!ACCEPTED.includes(file.type)) {
      toast.error('Unsupported file type', { description: 'Upload a JPEG, PNG or WebP image.' });
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error('File is too large', { description: `Maximum size is ${MAX_MB} MB.` });
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setProgress(0);
    try {
      const media = await mediaApi.upload(file, alt, setProgress);
      onChange(media.url);
      toast.success('Image uploaded');
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    } catch (error) {
      toast.error('Upload failed', { description: getErrorMessage(error) });
    } finally {
      setPreview(null);
      setProgress(null);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const shown = preview ?? value;
  const uploading = progress !== null;

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-muted/40 transition-colors',
          aspect === 'video' ? 'aspect-video' : 'aspect-square max-w-56',
          dragging ? 'border-brand bg-accent/40' : 'border-input',
        )}
      >
        {shown ? (
          <>
            <img src={shown} alt={alt || 'Selected image preview'} className={cn('size-full object-cover', uploading && 'opacity-60')} />
            {uploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 text-sm font-medium text-white">
                <Loader2 className="size-6 animate-spin" />
                Uploading… {progress}%
              </div>
            )}
            {!uploading && (
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="absolute top-2 right-2 shadow"
                onClick={() => onChange('')}
                aria-label="Remove image"
              >
                <X />
              </Button>
            )}
          </>
        ) : (
          <button
            type="button"
            id={id}
            onClick={() => inputRef.current?.click()}
            className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground"
            {...aria}
          >
            <ImageIcon className="size-8" aria-hidden="true" />
            <span>
              <span className="font-medium text-foreground">Click to upload</span> or drag and drop
            </span>
            <span className="text-xs">JPEG, PNG or WebP, up to {MAX_MB} MB</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          <Upload /> {value ? 'Replace' : 'Upload'}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setLibraryOpen(true)} disabled={uploading}>
          <Images /> Choose from library
        </Button>
      </div>

      <MediaLibraryDialog open={libraryOpen} onOpenChange={setLibraryOpen} onSelect={(m) => onChange(m.url)} />
    </div>
  );
}
