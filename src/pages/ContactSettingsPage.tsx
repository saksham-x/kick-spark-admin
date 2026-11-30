import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField, FormSection } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { UnsavedChangesGuard } from '@/components/common/UnsavedChangesGuard';
import { ErrorState, FormSkeleton } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { contactSettingsApi } from '@/lib/resources';
import { optionalEmail, optionalPhone, optionalUrl } from '@/lib/schemas';
import type { ContactSettings } from '@/types';

const schema = z.object({
  email: optionalEmail,
  phone: optionalPhone,
  alternativePhone: optionalPhone,
  address: z.string().trim().max(500),
  businessHours: z.string().trim().max(300),
  googleMapsUrl: optionalUrl,
  facebookUrl: optionalUrl,
  instagramUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  whatsappNumber: optionalPhone,
});
type FormValues = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as Array<keyof FormValues>;

const pick = (s: ContactSettings): FormValues => Object.fromEntries(FIELDS.map((k) => [k, s[k] ?? ''])) as FormValues;

export default function ContactSettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['contact-settings'], queryFn: contactSettingsApi.get });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: Object.fromEntries(FIELDS.map((k) => [k, ''])) as FormValues });

  useEffect(() => {
    if (query.data) reset(pick(query.data));
  }, [query.data, reset]);

  const save = useMutation({
    mutationFn: contactSettingsApi.update,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.setQueryData(['contact-settings'], res.data);
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError)) toast.error(getErrorMessage(e));
    },
  });

  if (query.isError) {
    return (
      <>
        <PageHeader title="Contact Settings" />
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
        title="Contact Settings"
        description="Contact details and social links shown in the website footer and Contact page. Empty fields are hidden."
        actions={
          <Button type="submit" variant="brand" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />} Save changes
          </Button>
        }
      />
      {query.isPending ? (
        <FormSkeleton />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <FormSection title="Contact information">
            <FormField label="Company email" error={errors.email?.message}>
              <Input type="email" {...register('email')} />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Phone number" error={errors.phone?.message}>
                <Input type="tel" {...register('phone')} />
              </FormField>
              <FormField label="Alternative phone" error={errors.alternativePhone?.message}>
                <Input type="tel" {...register('alternativePhone')} />
              </FormField>
            </div>
            <FormField label="WhatsApp number" error={errors.whatsappNumber?.message} hint="Include the country code, e.g. +1 555 123 4567.">
              <Input type="tel" {...register('whatsappNumber')} />
            </FormField>
            <FormField label="Office address" error={errors.address?.message}>
              <Textarea rows={3} {...register('address')} />
            </FormField>
            <FormField label="Business hours" error={errors.businessHours?.message} hint="e.g. Monday to Friday, 9:00 AM to 6:00 PM">
              <Input {...register('businessHours')} />
            </FormField>
            <FormField label="Google Maps URL" error={errors.googleMapsUrl?.message}>
              <Input type="url" placeholder="https://maps.google.com/…" {...register('googleMapsUrl')} />
            </FormField>
          </FormSection>
          <FormSection title="Social media">
            <FormField label="LinkedIn URL" error={errors.linkedinUrl?.message}>
              <Input type="url" {...register('linkedinUrl')} />
            </FormField>
            <FormField label="GitHub URL" error={errors.githubUrl?.message}>
              <Input type="url" {...register('githubUrl')} />
            </FormField>
            <FormField label="Facebook URL" error={errors.facebookUrl?.message}>
              <Input type="url" {...register('facebookUrl')} />
            </FormField>
            <FormField label="Instagram URL" error={errors.instagramUrl?.message}>
              <Input type="url" {...register('instagramUrl')} />
            </FormField>
          </FormSection>
        </div>
      )}
    </form>
  );
}
