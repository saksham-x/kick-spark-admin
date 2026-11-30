import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, GripVertical, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/api';

interface ReorderItem {
  id: string;
  label: string;
  sublabel?: string;
}

interface ReorderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  queryKey: unknown[];
  fetchItems: () => Promise<ReorderItem[]>;
  onSave: (ids: string[]) => Promise<unknown>;
  onSaved: () => void;
}

/** Loads the complete ordered list and lets the admin move items with keyboard-accessible buttons. */
export function ReorderDialog({ open, onOpenChange, title, queryKey, fetchItems, onSave, onSaved }: ReorderDialogProps) {
  const query = useQuery({ queryKey: [...queryKey, 'reorder'], queryFn: fetchItems, enabled: open, staleTime: 0 });
  const [items, setItems] = useState<ReorderItem[]>([]);

  useEffect(() => {
    if (query.data) setItems(query.data);
  }, [query.data]);

  const save = useMutation({
    mutationFn: () => onSave(items.map((i) => i.id)),
    onSuccess: () => {
      toast.success('Order saved');
      onSaved();
      onOpenChange(false);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const move = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item!);
      return next;
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Items appear on the website in this order.</DialogDescription>
        </DialogHeader>
        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : (
          <ol className="max-h-[55vh] divide-y overflow-y-auto rounded-md border">
            {items.map((item, index) => (
              <li key={item.id} className="flex items-center gap-2 px-3 py-2">
                <GripVertical className="size-4 text-muted-foreground" aria-hidden="true" />
                <span className="w-6 text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.label}</p>
                  {item.sublabel && <p className="truncate text-xs text-muted-foreground">{item.sublabel}</p>}
                </div>
                <Button variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${item.label} up`}>
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={`Move ${item.label} down`}
                >
                  <ArrowDown />
                </Button>
              </li>
            ))}
          </ol>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="brand" disabled={save.isPending || items.length === 0} onClick={() => save.mutate()}>
            {save.isPending && <Loader2 className="animate-spin" />} Save order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
