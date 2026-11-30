import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField, FormSection, SwitchRow } from '@/components/common/FormField';
import { ImageUpload } from '@/components/common/ImageUpload';
import { PageHeader } from '@/components/common/PageHeader';
import { UnsavedChangesGuard } from '@/components/common/UnsavedChangesGuard';
import { ErrorState, FormSkeleton } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors, getErrorMessage } from '@/lib/api';
import { teamApi } from '@/lib/resources';
import { optionalEmail, optionalUrl } from '@/lib/schemas';
import type { TeamMember } from '@/types';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  designation: z.string().trim().min(2, 'Designation is required').max(100),
  bio: z.string().trim().max(2000),
  profileImage: z.string(),
  email: optionalEmail,
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  isFeatured: z.boolean(),
  isActive: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  fullName: '',
  designation: '',
  bio: '',
  profileImage: '',
  email: '',
  linkedinUrl: '',
  githubUrl: '',
  isFeatured: false,
  isActive: true,
};

const toForm = (m: TeamMember): FormValues => ({
  fullName: m.fullName,
  designation: m.designation,
  bio: m.bio,
  profileImage: m.profileImage,
  email: m.email,
  linkedinUrl: m.linkedinUrl,
  githubUrl: m.githubUrl,
  isFeatured: m.isFeatured,
  isActive: m.isActive,
});

export default function TeamFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['team', id], queryFn: () => teamApi.get(id!), enabled: !isNew });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  useEffect(() => {
    if (query.data) reset(toForm(query.data));
  }, [query.data, reset]);

  const save = useMutation({
    mutationFn: (values: FormValues) => (isNew ? teamApi.create(values) : teamApi.update(id!, values)),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ['team'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      reset(toForm(res.data));
      if (isNew) setTimeout(() => navigate(`/team/${res.data._id}`, { replace: true }), 0);
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(getErrorMessage(error));
      else toast.error('Please fix the highlighted fields.');
    },
  });

  if (!isNew && query.isError) {
    return (
      <>
        <PageHeader title="Edit team member" backTo="/team" />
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
        title={isNew ? 'Add team member' : 'Edit team member'}
        description="Only add real people with their consent. Use clearly marked placeholders during development."
        backTo="/team"
        actions={
          <Button type="submit" variant="brand" disabled={isSubmitting || (!isNew && !isDirty)}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />}
            {isNew ? 'Add member' : 'Save changes'}
          </Button>
        }
      />

      {!isNew && query.isPending ? (
        <FormSkeleton />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <FormSection title="Profile">
              <div className="grid gap-5 md:grid-cols-2">
                <FormField label="Full name" error={errors.fullName?.message} required>
                  <Input autoComplete="off" {...register('fullName')} />
                </FormField>
                <FormField label="Designation" error={errors.designation?.message} required>
                  <Input {...register('designation')} />
                </FormField>
              </div>
              <FormField label="Biography" error={errors.bio?.message}>
                <Textarea rows={6} {...register('bio')} />
              </FormField>
            </FormSection>
            <FormSection title="Contact and social links" description="All optional. Shown publicly on the team card.">
              <FormField label="Email" error={errors.email?.message}>
                <Input type="email" autoComplete="off" {...register('email')} />
              </FormField>
              <div className="grid gap-5 md:grid-cols-2">
                <FormField label="LinkedIn URL" error={errors.linkedinUrl?.message}>
                  <Input type="url" placeholder="https://www.linkedin.com/in/…" {...register('linkedinUrl')} />
                </FormField>
                <FormField label="GitHub URL" error={errors.githubUrl?.message}>
                  <Input type="url" placeholder="https://github.com/…" {...register('githubUrl')} />
                </FormField>
              </div>
            </FormSection>
          </div>
          <div className="space-y-6">
            <FormSection title="Visibility">
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <SwitchRow label="Active" description="Inactive members are hidden from the website.">
                    <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Active" />
                  </SwitchRow>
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
            <FormSection title="Profile image">
              <Controller
                control={control}
                name="profileImage"
                render={({ field }) => (
                  <FormField label="Photo" error={errors.profileImage?.message}>
                    <ImageUpload value={field.value} onChange={field.onChange} aspect="square" alt={watch('fullName')} />
                  </FormField>
                )}
              />
            </FormSection>
          </div>
        </div>
      )}
    </form>
  );
}
