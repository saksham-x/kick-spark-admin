import { useEffect } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField, FormSection } from '@/components/common/FormField';
import { ImageUpload } from '@/components/common/ImageUpload';
import { PageHeader } from '@/components/common/PageHeader';
import { SeoSection } from '@/components/common/SeoSection';
import { UnsavedChangesGuard } from '@/components/common/UnsavedChangesGuard';
import { ErrorState, FormSkeleton } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { aboutApi } from '@/lib/resources';
import { seoFields } from '@/lib/schemas';

const schema = z.object({
  pageTitle: z.string().trim().min(1, 'Page title is required').max(120),
  subtitle: z.string().trim().max(240),
  description: z.string().trim().max(5000),
  mission: z.string().trim().max(1000),
  vision: z.string().trim().max(1000),
  coreValues: z.array(z.object({ title: z.string().trim().min(1, 'Title is required').max(80), description: z.string().trim().max(400) })).max(12),
  companyImage: z.string(),
  companyImageAlt: z.string().trim().max(200),
  homeIntro: z.string().trim().max(1500),
  seo: seoFields,
});
type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  pageTitle: '',
  subtitle: '',
  description: '',
  mission: '',
  vision: '',
  coreValues: [],
  companyImage: '',
  companyImageAlt: '',
  homeIntro: '',
  seo: { title: '', description: '' },
};

export default function AboutPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['about'], queryFn: aboutApi.get });

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = form;
  const values = useFieldArray({ control, name: 'coreValues' });

  useEffect(() => {
    if (query.data) {
      const d = query.data;
      reset({
        pageTitle: d.pageTitle,
        subtitle: d.subtitle,
        description: d.description,
        mission: d.mission,
        vision: d.vision,
        coreValues: d.coreValues,
        companyImage: d.companyImage,
        companyImageAlt: d.companyImageAlt,
        homeIntro: d.homeIntro,
        seo: { title: d.seo?.title ?? '', description: d.seo?.description ?? '' },
      });
    }
  }, [query.data, reset]);

  const mutation = useMutation({
    mutationFn: aboutApi.update,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.setQueryData(['about'], res.data);
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(getErrorMessage(error));
    },
  });

  const onSubmit = (v: FormValues) => mutation.mutateAsync(v).catch(() => undefined);

  if (query.isError) {
    return (
      <>
        <PageHeader title="About Us" />
        <Card>
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </Card>
      </>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <UnsavedChangesGuard when={isDirty && !isSubmitting} />
      <PageHeader
        title="About Us"
        description="Content for the About page and the introduction section on the homepage."
        actions={
          <Button type="submit" variant="brand" disabled={isSubmitting || !isDirty || query.isPending}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />} Save changes
          </Button>
        }
      />

      {query.isPending ? (
        <FormSkeleton />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <FormSection title="Page content">
              <FormField label="Page title" error={errors.pageTitle?.message} required>
                <Input {...register('pageTitle')} />
              </FormField>
              <FormField label="Subtitle" error={errors.subtitle?.message}>
                <Input {...register('subtitle')} />
              </FormField>
              <FormField label="Company description" error={errors.description?.message} hint="Separate paragraphs with a blank line.">
                <Textarea rows={7} {...register('description')} />
              </FormField>
              <div className="grid gap-5 md:grid-cols-2">
                <FormField label="Mission" error={errors.mission?.message}>
                  <Textarea rows={4} {...register('mission')} />
                </FormField>
                <FormField label="Vision" error={errors.vision?.message}>
                  <Textarea rows={4} {...register('vision')} />
                </FormField>
              </div>
            </FormSection>

            <FormSection title="Core values" description="Shown as a grid on the About page.">
              {values.fields.length === 0 && <p className="text-sm text-muted-foreground">No core values yet.</p>}
              {values.fields.map((field, index) => (
                <div key={field.id} className="grid gap-3 rounded-md border p-3 md:grid-cols-[1fr_2fr_auto]">
                  <FormField label={`Value ${index + 1} title`} error={errors.coreValues?.[index]?.title?.message}>
                    <Input {...register(`coreValues.${index}.title`)} />
                  </FormField>
                  <FormField label="Description" error={errors.coreValues?.[index]?.description?.message}>
                    <Input {...register(`coreValues.${index}.description`)} />
                  </FormField>
                  <Button type="button" variant="ghost" size="icon" className="self-end" onClick={() => values.remove(index)} aria-label={`Remove value ${index + 1}`}>
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" disabled={values.fields.length >= 12} onClick={() => values.append({ title: '', description: '' })}>
                <Plus /> Add value
              </Button>
            </FormSection>

            <FormSection title="Homepage introduction" description="Short summary shown in the About section of the homepage.">
              <FormField label="Introduction" error={errors.homeIntro?.message}>
                <Textarea rows={4} {...register('homeIntro')} />
              </FormField>
            </FormSection>
          </div>

          <div className="space-y-6">
            <FormSection title="Company image">
              <Controller
                control={control}
                name="companyImage"
                render={({ field }) => (
                  <FormField label="Image" error={errors.companyImage?.message}>
                    <ImageUpload value={field.value} onChange={field.onChange} alt={form.getValues('companyImageAlt')} />
                  </FormField>
                )}
              />
              <FormField label="Alt text" error={errors.companyImageAlt?.message} hint="Describe the image for screen-reader users.">
                <Input {...register('companyImageAlt')} />
              </FormField>
            </FormSection>
            <SeoSection register={register} errors={errors.seo} />
          </div>
        </div>
      )}
    </form>
  );
}
