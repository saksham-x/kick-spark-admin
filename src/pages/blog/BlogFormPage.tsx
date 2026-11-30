import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { FieldSelect } from '@/components/common/FieldSelect';
import { FormField, FormSection, SwitchRow } from '@/components/common/FormField';
import { ImageUpload } from '@/components/common/ImageUpload';
import { ListInput } from '@/components/common/ListInput';
import { PageHeader } from '@/components/common/PageHeader';
import { SeoSection } from '@/components/common/SeoSection';
import { StatusBadge } from '@/components/common/StatusBadge';
import { UnsavedChangesGuard } from '@/components/common/UnsavedChangesGuard';
import { ErrorState, FormSkeleton } from '@/components/common/states';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { blogApi, blogCategoriesApi } from '@/lib/resources';
import { optionalSlug, seoFields } from '@/lib/schemas';
import { formatDateTime } from '@/lib/utils';
import type { BlogPost } from '@/types';

const schema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  slug: optionalSlug,
  excerpt: z.string().trim().min(10, 'Excerpt must be at least 10 characters').max(400),
  content: z.string(),
  featuredImage: z.string(),
  authorName: z.string().trim().min(2, 'Author name is required').max(100),
  category: z.string(),
  tags: z.array(z.string()).max(15),
  isFeatured: z.boolean(),
  publishedAt: z.string(),
  seo: seoFields,
});
type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  featuredImage: '',
  authorName: 'KickSpark Team',
  category: '',
  tags: [],
  isFeatured: false,
  publishedAt: '',
  seo: { title: '', description: '' },
};

/** ISO string → value for <input type="datetime-local"> in local time. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const toForm = (p: BlogPost): FormValues => ({
  title: p.title,
  slug: p.slug,
  excerpt: p.excerpt,
  content: p.content ?? '',
  featuredImage: p.featuredImage,
  authorName: p.authorName,
  category: p.category?._id ?? '',
  tags: p.tags,
  isFeatured: p.isFeatured,
  publishedAt: toLocalInput(p.publishedAt),
  seo: { title: p.seo?.title ?? '', description: p.seo?.description ?? '' },
});

export default function BlogFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ['blogs', id], queryFn: () => blogApi.get(id!), enabled: !isNew });
  const categories = useQuery({ queryKey: ['blog-categories'], queryFn: blogCategoriesApi.list });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  useEffect(() => {
    if (query.data) reset(toForm(query.data));
  }, [query.data, reset]);

  const currentStatus = query.data?.status ?? 'draft';

  const save = useMutation({
    mutationFn: ({ values, status }: { values: FormValues; status: 'draft' | 'published' }) => {
      const body = {
        ...values,
        status,
        category: values.category || null,
        publishedAt: values.publishedAt ? new Date(values.publishedAt).toISOString() : null,
      };
      return isNew ? blogApi.create(body) : blogApi.update(id!, body);
    },
    onSuccess: (res, { status }) => {
      toast.success(status === 'published' && currentStatus !== 'published' ? 'Blog post published' : res.message);
      void queryClient.invalidateQueries({ queryKey: ['blogs'] });
      void queryClient.invalidateQueries({ queryKey: ['blog-categories'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.setQueryData(['blogs', res.data._id], res.data);
      reset(toForm(res.data));
      if (isNew) setTimeout(() => navigate(`/blog/${res.data._id}`, { replace: true }), 0);
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(getErrorMessage(error));
      else toast.error('Please fix the highlighted fields.');
    },
  });

  const submit = (status: 'draft' | 'published') =>
    handleSubmit((values) => save.mutateAsync({ values, status }).catch(() => undefined));

  if (!isNew && query.isError) {
    return (
      <>
        <PageHeader title="Edit post" backTo="/blog" />
        <Card>
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </Card>
      </>
    );
  }

  const busy = isSubmitting || save.isPending;

  return (
    <form onSubmit={submit(currentStatus)} noValidate>
      <UnsavedChangesGuard when={isDirty && !busy} />
      <PageHeader
        title={isNew ? 'New blog post' : 'Edit blog post'}
        backTo="/blog"
        actions={
          <>
            {currentStatus === 'published' ? (
              <Button type="button" variant="outline" disabled={busy} onClick={submit('draft')}>
                Unpublish
              </Button>
            ) : (
              <Button type="button" variant="outline" disabled={busy} onClick={submit('draft')}>
                <Save /> Save draft
              </Button>
            )}
            <Button type="button" variant="brand" disabled={busy} onClick={submit('published')}>
              {busy ? <Loader2 className="animate-spin" /> : <Send />}
              {currentStatus === 'published' ? 'Update' : 'Publish'}
            </Button>
          </>
        }
      />

      {!isNew && query.isPending ? (
        <FormSkeleton />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <FormSection title="Content">
              <FormField label="Title" error={errors.title?.message} required>
                <Input {...register('title')} />
              </FormField>
              <FormField label="Slug" error={errors.slug?.message} hint="Leave blank to generate from the title. Changing it breaks existing links.">
                <Input {...register('slug')} />
              </FormField>
              <FormField label="Excerpt" error={errors.excerpt?.message} hint="A short summary shown on blog cards and in search results." required>
                <Textarea rows={3} {...register('excerpt')} />
              </FormField>
              <Controller
                control={control}
                name="content"
                render={({ field }) => (
                  <FormField label="Body" error={errors.content?.message}>
                    <RichTextEditor value={field.value} onChange={field.onChange} placeholder="Write your article…" />
                  </FormField>
                )}
              />
            </FormSection>
          </div>

          <div className="space-y-6">
            <FormSection title="Publishing">
              {!isNew && query.data && (
                <div className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <StatusBadge status={query.data.status} />
                </div>
              )}
              <FormField
                label="Publish date"
                error={errors.publishedAt?.message}
                hint="Optional. Set automatically on first publish. A future date schedules the post."
              >
                <Input type="datetime-local" {...register('publishedAt')} />
              </FormField>
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <SwitchRow label="Featured" description="Prioritised on the homepage.">
                    <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Featured" />
                  </SwitchRow>
                )}
              />
              {query.data && <p className="text-xs text-muted-foreground">Last updated {formatDateTime(query.data.updatedAt)}</p>}
            </FormSection>

            <FormSection title="Organisation">
              <FormField label="Author name" error={errors.authorName?.message} required>
                <Input {...register('authorName')} />
              </FormField>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <FormField label="Category" error={errors.category?.message}>
                    <FieldSelect
                      value={field.value || 'none'}
                      onChange={(v) => field.onChange(v === 'none' ? '' : v)}
                      options={[{ value: 'none', label: 'Uncategorised' }, ...(categories.data ?? []).map((c) => ({ value: c._id, label: c.name }))]}
                    />
                  </FormField>
                )}
              />
              <Controller
                control={control}
                name="tags"
                render={({ field }) => (
                  <FormField label="Tags" error={errors.tags?.message} hint="Lowercase keywords, up to 15.">
                    <ListInput value={field.value} onChange={(tags) => field.onChange(tags.map((t) => t.toLowerCase()))} placeholder="Add a tag" maxItems={15} />
                  </FormField>
                )}
              />
            </FormSection>

            <FormSection title="Featured image">
              <Controller
                control={control}
                name="featuredImage"
                render={({ field }) => (
                  <FormField label="Image" error={errors.featuredImage?.message}>
                    <ImageUpload value={field.value} onChange={field.onChange} />
                  </FormField>
                )}
              />
            </FormSection>

            <SeoSection register={register} errors={errors.seo} />
          </div>
        </div>
      )}
    </form>
  );
}
