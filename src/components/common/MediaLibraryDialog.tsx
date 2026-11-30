import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { Check, ImageOff, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination, SearchInput } from '@/components/common/DataTableToolbar';
import { EmptyState, ErrorState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/api';
import { mediaApi } from '@/lib/resources';
import { cn, formatBytes } from '@/lib/utils';
import type { ApiErrorBody, Media, MediaReference } from '@/types';

interface MediaLibraryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (media: Media) => void;
}

export function MediaLibraryDialog({ open, onOpenChange, onSelect }: MediaLibraryDialogProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Media | null>(null);
  const [toDelete, setToDelete] = useState<Media | null>(null);

  const query = useQuery({
    queryKey: ['media', { page, search }],
    queryFn: () => mediaApi.list({ page, limit: 12, search }),
    enabled: open,
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (id: string) => mediaApi.remove(id),
    onSuccess: () => {
      toast.success('Image deleted');
      setToDelete(null);
      setSelected(null);
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (error) => {
      const body = error instanceof AxiosError ? (error.response?.data as ApiErrorBody | undefined) : undefined;
      const refs = body?.errors && !Array.isArray(body.errors) ? (body.errors.references as MediaReference[] | undefined) : undefined;
      toast.error(getErrorMessage(error), {
        description: refs?.length ? `Used by: ${refs.map((r) => `${r.title} (${r.type})`).join(', ')}` : undefined,
      });
      setToDelete(null);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Media library</DialogTitle>
          <DialogDescription>Choose a previously uploaded image. Images still used by content cannot be deleted.</DialogDescription>
        </DialogHeader>

        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by file name or alt text"
        />

        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square" />
            ))}
          </div>
        ) : query.data.items.length === 0 ? (
          <EmptyState icon={ImageOff} title="No images yet" description="Uploaded images will appear here." />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {query.data.items.map((media) => {
              const isSelected = selected?._id === media._id;
              return (
                <li key={media._id} className="group relative">
                  <button
                    type="button"
                    onClick={() => setSelected(media)}
                    aria-pressed={isSelected}
                    className={cn(
                      'block aspect-square w-full overflow-hidden rounded-md border-2 bg-muted',
                      isSelected ? 'border-brand' : 'border-transparent hover:border-input',
                    )}
                  >
                    <img src={media.url} alt={media.alt || media.originalName} loading="lazy" className="size-full object-cover" />
                    {isSelected && (
                      <span className="absolute top-2 left-2 flex size-6 items-center justify-center rounded-full bg-brand text-brand-foreground">
                        <Check className="size-4" />
                      </span>
                    )}
                  </button>
                  <Button
                    variant="destructive"
                    size="icon-sm"
                    className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                    onClick={() => setToDelete(media)}
                    aria-label={`Delete ${media.originalName}`}
                  >
                    <Trash2 />
                  </Button>
                  <p className="mt-1 truncate text-xs text-muted-foreground" title={media.originalName}>
                    {media.originalName} · {formatBytes(media.size)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        <Pagination meta={query.data?.meta} onPageChange={setPage} />

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="brand"
            disabled={!selected}
            onClick={() => {
              if (selected) onSelect(selected);
              onOpenChange(false);
            }}
          >
            Use selected image
          </Button>
        </div>

        <ConfirmDialog
          open={toDelete !== null}
          onOpenChange={(o) => !o && setToDelete(null)}
          title="Delete this image?"
          description="The file will be permanently removed. This is blocked if any content still uses it."
          loading={remove.isPending}
          onConfirm={() => toDelete && remove.mutate(toDelete._id)}
        />
        {remove.isPending && <Loader2 className="sr-only" aria-label="Deleting" />}
      </DialogContent>
    </Dialog>
  );
}
