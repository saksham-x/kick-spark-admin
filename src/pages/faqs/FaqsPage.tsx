import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpDown, HelpCircle, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination, SearchInput, SortableHead, Toolbar } from '@/components/common/DataTableToolbar';
import { FieldSelect } from '@/components/common/FieldSelect';
import { FormField, SwitchRow } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { ReorderDialog } from '@/components/common/ReorderDialog';
import { EmptyState, ErrorState, TableSkeletonRows } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useTableState } from '@/hooks/useTableState';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { faqsApi } from '@/lib/resources';
import type { Faq } from '@/types';

const schema = z.object({
  question: z.string().trim().min(5, 'Question must be at least 5 characters').max(300),
  answer: z.string().trim().min(2, 'Answer is required').max(3000),
  category: z.string().trim().min(1, 'Category is required').max(60),
  isActive: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

function FaqDialog({
  faq,
  open,
  onOpenChange,
  categories,
  onSaved,
}: {
  faq: Faq | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  categories: string[];
  onSaved: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset({ question: faq?.question ?? '', answer: faq?.answer ?? '', category: faq?.category ?? 'General', isActive: faq?.isActive ?? true });
    }
  }, [open, faq, reset]);

  const save = useMutation({
    mutationFn: (v: FormValues) => (faq ? faqsApi.update(faq._id, v) : faqsApi.create(v)),
    onSuccess: (res) => {
      toast.success(res.message);
      onSaved();
      onOpenChange(false);
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError)) toast.error(getErrorMessage(e));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <form onSubmit={handleSubmit((v) => save.mutateAsync(v).catch(() => undefined))} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{faq ? 'Edit FAQ' : 'New FAQ'}</DialogTitle>
            <DialogDescription>Answers are shown as plain text in an accordion on the website.</DialogDescription>
          </DialogHeader>
          <FormField label="Question" error={errors.question?.message} required>
            <Input {...register('question')} />
          </FormField>
          <FormField label="Answer" error={errors.answer?.message} required>
            <Textarea rows={5} {...register('answer')} />
          </FormField>
          <FormField label="Category" error={errors.category?.message} hint="Type a new category or reuse an existing one." required>
            <Input list="faq-categories" {...register('category')} />
          </FormField>
          <datalist id="faq-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <SwitchRow label="Active" description="Inactive FAQs are hidden from the website.">
                <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Active" />
              </SwitchRow>
            )}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />} {faq ? 'Save changes' : 'Create FAQ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const DEFAULTS = { sort: 'order', order: 'asc' as const, limit: 20, filters: { category: 'all', active: 'all' } };

export default function FaqsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const table = useTableState(DEFAULTS);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Faq | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  // Support the "Add FAQ" quick action from the dashboard.
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setDialogOpen(true);
      setSearchParams((p) => {
        p.delete('new');
        return p;
      }, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = { page: table.page, limit: table.limit, search: table.search, sort: table.sort, order: table.order, ...table.filters };
  const query = useQuery({ queryKey: ['faqs', params], queryFn: () => faqsApi.list(params), placeholderData: keepPreviousData });
  const categories = useQuery({ queryKey: ['faqs', 'categories'], queryFn: faqsApi.categories });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['faqs'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const toggle = useMutation({
    mutationFn: (faq: Faq) => faqsApi.update(faq._id, { isActive: !faq.isActive }),
    onSuccess: (res) => {
      toast.success(res.data.isActive ? 'FAQ enabled' : 'FAQ disabled');
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => faqsApi.remove(id),
    onSuccess: () => {
      toast.success('FAQ deleted');
      setToDelete(null);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const openDialog = (faq: Faq | null) => {
    setEditing(faq);
    setDialogOpen(true);
  };

  const filtered = table.search || table.filters.category !== 'all' || table.filters.active !== 'all';

  return (
    <>
      <PageHeader
        title="FAQs"
        description="Frequently asked questions shown on the FAQ page and homepage."
        actions={
          <>
            <Button variant="outline" onClick={() => setReorderOpen(true)}>
              <ArrowUpDown /> Reorder
            </Button>
            <Button variant="brand" onClick={() => openDialog(null)}>
              <Plus /> New FAQ
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <Toolbar>
          <SearchInput value={table.search} onChange={(search) => table.update({ search })} placeholder="Search questions and answers" />
          <div className="flex gap-2 sm:ml-auto">
            <FieldSelect
              aria-label="Filter by category"
              className="w-40"
              value={table.filters.category!}
              onChange={(category) => table.update({ category: category === 'all' ? undefined : category })}
              options={[{ value: 'all', label: 'All categories' }, ...(categories.data ?? []).map((c) => ({ value: c, label: c }))]}
            />
            <FieldSelect
              aria-label="Filter by status"
              className="w-32"
              value={table.filters.active!}
              onChange={(active) => table.update({ active: active === 'all' ? undefined : active })}
              options={[
                { value: 'all', label: 'All' },
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
            />
          </div>
        </Toolbar>

        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !query.isPending && query.data.items.length === 0 ? (
          <EmptyState
            icon={HelpCircle}
            title={filtered ? 'No FAQs match your filters' : 'No FAQs yet'}
            description={filtered ? 'Try a different search or filter.' : 'Answer common questions before customers ask them.'}
            action={
              !filtered && (
                <Button variant="brand" onClick={() => openDialog(null)}>
                  <Plus /> New FAQ
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortableHead label="#" field="order" sort={table.sort} order={table.order} onSort={table.toggleSort} className="w-14" />
                <SortableHead label="Question" field="question" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <SortableHead label="Category" field="category" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <TableHead>Active</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isPending ? (
                <TableSkeletonRows cols={5} />
              ) : (
                query.data.items.map((faq) => (
                  <TableRow key={faq._id}>
                    <TableCell className="text-muted-foreground tabular-nums">{faq.order + 1}</TableCell>
                    <TableCell className="max-w-lg">
                      <p className="font-medium">{faq.question}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{faq.answer}</p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{faq.category}</TableCell>
                    <TableCell>
                      <Switch
                        checked={faq.isActive}
                        onCheckedChange={() => toggle.mutate(faq)}
                        aria-label={`${faq.isActive ? 'Disable' : 'Enable'} "${faq.question}"`}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" onClick={() => openDialog(faq)} aria-label={`Edit "${faq.question}"`}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setToDelete(faq)} aria-label={`Delete "${faq.question}"`}>
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
        <Pagination meta={query.data?.meta} onPageChange={table.setPage} />
      </Card>

      <FaqDialog faq={editing} open={dialogOpen} onOpenChange={setDialogOpen} categories={categories.data ?? []} onSaved={invalidate} />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete FAQ?"
        description="This question will be permanently removed. You can disable it instead to hide it temporarily."
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete._id)}
      />

      <ReorderDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        title="Reorder FAQs"
        queryKey={['faqs']}
        fetchItems={async () =>
          (await faqsApi.list({ limit: 100, sort: 'order', order: 'asc' })).items.map((f) => ({ id: f._id, label: f.question, sublabel: f.category }))
        }
        onSave={faqsApi.reorder}
        onSaved={invalidate}
      />
    </>
  );
}
