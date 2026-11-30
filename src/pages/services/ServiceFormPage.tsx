import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { FieldSelect } from '@/components/common/FieldSelect';
import { FormField, FormSection, SwitchRow } from '@/components/common/FormField';
import { ImageUpload } from '@/components/common/ImageUpload';
import { ListInput } from '@/components/common/ListInput';
import { PageHeader } from '@/components/common/PageHeader';
import { SeoSection } from '@/components/common/SeoSection';
import { UnsavedChangesGuard } from '@/components/common/UnsavedChangesGuard';
import { ErrorState, FormSkeleton } from '@/components/common/states';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { SERVICE_ICONS } from '@/lib/icons';
import { servicesApi } from '@/lib/resources';
import { optionalSlug, seoFields, statusOptions } from '@/lib/schemas';
import type { Service } from '@/types';

const schema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120),
  slug: optionalSlug,
  shortDescription: z.string().trim().min(10, 'Short description must be at least 10 characters').max(300),
  fullDescription: z.string(),
  icon: z.string().min(1),
  featuredImage: z.string(),
  features: z.array(z.string()).max(20),
  benefits: z.array(z.string()).max(20),
  isFeatured: z.boolean(),
  status: z.enum(['draft', 'published']),
  seo: seoFields,
});
type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  title: '',
  slug: '',
  shortDescription: '',
  fullDescription: '',
  icon: 'code',
  featuredImage: '',
  features: [],
  benefits: [],
  isFeatured: false,
  status: 'draft',
  seo: { title: '', description: '' },
};

function toForm(s: Service): FormValues {
  return {
    title: s.title,
    slug: s.slug,
    shortDescription: s.shortDescription,
    fullDescription: s.fullDescription ?? '',
    icon: s.icon,
    featuredImage: s.featuredImage,
    features: s.features,
    benefits: s.benefits,
    isFeatured: s.isFeatured,
    status: s.status,
    seo: { title: s.seo?.title ?? '', description: s.seo?.description ?? '' },
  };
}

export default function ServiceFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ['services', id], queryFn: () => servicesApi.get(id!), enabled: !isNew });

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

  const save = useMutation({
    mutationFn: (values: FormValues) => (isNew ? servicesApi.create(values) : servicesApi.update(id!, values)),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ['services'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      reset(toForm(res.data));
      // Navigate after the reset has re-rendered, so the unsaved-changes guard sees a clean form.
      if (isNew) setTimeout(() => navigate(`/services/${res.data._id}`, { replace: true }), 0);
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(getErrorMessage(error));
      else toast.error('Please fix the highlighted fields.');
    },
  });

  if (!isNew && query.isError) {
    return (
      <>
        <PageHeader title="Edit service" backTo="/services" />
        <Card>
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </Card>
      </>
    );
  }

  return (
    <form onSubmit={handleSubmit((v) => save.mutateAsync(v).catch(() => undefined))} noValidate>
      <UnsavedChangesGuard when={isDirty && !isSubmitting} />
      <PageHeader
        title={isNew ? 'New service' : 'Edit service'}
        backTo="/services"
        actions={
          <Button type="submit" variant="brand" disabled={isSubmitting || (!isNew && !isDirty)}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />}
            {isNew ? 'Create service' : 'Save changes'}
          </Button>
        }
      />

      {!isNew && query.isPending ? (
        <FormSkeleton />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <FormSection title="Details">
              <FormField label="Title" error={errors.title?.message} required>
                <Input {...register('title')} />
              </FormField>
              <FormField label="Slug" error={errors.slug?.message} hint="Used in the URL. Leave blank to generate it from the title.">
                <Input placeholder="custom-software-development" {...register('slug')} />
              </FormField>
              <FormField label="Short description" error={errors.shortDescription?.message} hint="Shown on service cards (10–300 characters)." required>
                <Textarea rows={3} {...register('shortDescription')} />
              </FormField>
              <Controller
                control={control}
                name="fullDescription"
                render={({ field }) => (
                  <FormField label="Full description" error={errors.fullDescription?.message}>
                    <RichTextEditor value={field.value} onChange={field.onChange} placeholder="Describe the service in detail…" />
                  </FormField>
                )}
              />
            </FormSection>

            <FormSection title="Features and benefits">
              <Controller
                control={control}
                name="features"
                render={({ field }) => (
                  <FormField label="Features" error={errors.features?.message}>
                    <ListInput value={field.value} onChange={field.onChange} placeholder="Add a feature and press Enter" />
                  </FormField>
                )}
              />
              <Controller
                control={control}
                name="benefits"
                render={({ field }) => (
                  <FormField label="Benefits" error={errors.benefits?.message}>
                    <ListInput value={field.value} onChange={field.onChange} placeholder="Add a benefit and press Enter" />
                  </FormField>
                )}
              />
            </FormSection>
          </div>

          <div className="space-y-6">
            <FormSection title="Publishing">
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <FormField label="Status" error={errors.status?.message}>
                    <FieldSelect value={field.value} onChange={field.onChange} options={statusOptions} />
                  </FormField>
                )}
              />
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <SwitchRow label="Featured" description="Show on the homepage.">
                    <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Featured" />
                  </SwitchRow>
                )}
              />
            </FormSection>

            <FormSection title="Appearance">
              <Controller
                control={control}
                name="icon"
                render={({ field }) => (
                  <FormField label="Icon" error={errors.icon?.message}>
                    <FieldSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={Object.entries(SERVICE_ICONS).map(([value, { label }]) => ({ value, label }))}
                    />
                  </FormField>
                )}
              />
              <Controller
                control={control}
                name="featuredImage"
                render={({ field }) => (
                  <FormField label="Featured image" error={errors.featuredImage?.message}>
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
