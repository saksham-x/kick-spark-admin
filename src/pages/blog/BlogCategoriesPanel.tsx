import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderOpen, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { EmptyState, ErrorState, TableSkeletonRows } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { blogCategoriesApi } from '@/lib/resources';
import { optionalSlug } from '@/lib/schemas';
import type { BlogCategory } from '@/types';

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  slug: optionalSlug,
  description: z.string().trim().max(300),
});
type FormValues = z.infer<typeof schema>;

function CategoryDialog({ category, open, onOpenChange }: { category: BlogCategory | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { name: category?.name ?? '', slug: category?.slug ?? '', description: category?.description ?? '' },
  });

  const save = useMutation({
    mutationFn: (v: FormValues) => (category ? blogCategoriesApi.update(category._id, v) : blogCategoriesApi.create(v)),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ['blog-categories'] });
      onOpenChange(false);
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError)) toast.error(getErrorMessage(e));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit((v) => save.mutateAsync(v).catch(() => undefined))} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
          </DialogHeader>
          <FormField label="Name" error={errors.name?.message} required>
            <Input {...register('name')} />
          </FormField>
          <FormField label="Slug" error={errors.slug?.message} hint="Leave blank to generate from the name.">
            <Input {...register('slug')} />
          </FormField>
          <FormField label="Description" error={errors.description?.message}>
            <Textarea rows={3} {...register('description')} />
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BlogCategoriesPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['blog-categories'], queryFn: blogCategoriesApi.list });
  const [editing, setEditing] = useState<BlogCategory | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<BlogCategory | null>(null);

  const remove = useMutation({
    mutationFn: (id: string) => blogCategoriesApi.remove(id),
    onSuccess: () => {
      toast.success('Category deleted');
      setToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ['blog-categories'] });
    },
    onError: (e) => {
      toast.error(getErrorMessage(e));
      setToDelete(null);
    },
  });

  const openDialog = (category: BlogCategory | null) => {
    setEditing(category);
    setDialogOpen(true);
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b p-4">
        <p className="text-sm text-muted-foreground">Categories group posts on the public blog.</p>
        <Button variant="brand" size="sm" onClick={() => openDialog(null)}>
          <Plus /> New category
        </Button>
      </div>
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.isPending && query.data.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No categories yet" description="Create a category to organise your posts." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Posts</TableHead>
              <TableHead className="w-24">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isPending ? (
              <TableSkeletonRows cols={4} rows={3} />
            ) : (
              query.data.map((c) => (
                <TableRow key={c._id}>
                  <TableCell>
                    <p className="font-medium">{c.name}</p>
                    {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{c.slug}</TableCell>
                  <TableCell className="tabular-nums">{c.postCount ?? 0}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-sm" onClick={() => openDialog(c)} aria-label={`Edit ${c.name}`}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`}>
                      <Trash2 />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      <CategoryDialog category={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete category?"
        description="Categories that still contain posts cannot be deleted. Move those posts to another category first."
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete._id)}
      />
    </Card>
  );
}
