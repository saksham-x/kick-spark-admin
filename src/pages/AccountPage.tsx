import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField, FormSection } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { PasswordInput } from '@/components/common/PasswordInput';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { api, applyServerErrors, getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(10, 'Password must be at least 10 characters')
      .max(128)
      .regex(/[a-z]/, 'Password must contain a lowercase letter')
      .regex(/[A-Z]/, 'Password must contain an uppercase letter')
      .regex(/\d/, 'Password must contain a number'),
    confirmPassword: z.string().min(1, 'Please confirm the new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
  .refine((v) => v.newPassword !== v.currentPassword, { message: 'Choose a password different from the current one', path: ['newPassword'] });
type FormValues = z.infer<typeof schema>;

export default function AccountPage() {
  const { user } = useAuth();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });

  const change = useMutation({
    mutationFn: (v: FormValues) => api.patch('/auth/change-password', v),
    onSuccess: () => {
      toast.success('Password updated', { description: 'Any other signed-in sessions have been signed out.' });
      reset();
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError)) toast.error(getErrorMessage(e));
    },
  });

  return (
    <>
      <PageHeader title="Account Settings" description="Your administrator profile and password." />
      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title="Profile">
          <dl className="grid gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd className="font-medium">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-medium">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="font-medium capitalize">{user?.role}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Last sign-in</dt>
              <dd className="font-medium">{formatDateTime(user?.lastLoginAt)}</dd>
            </div>
          </dl>
        </FormSection>

        <form onSubmit={handleSubmit((v) => change.mutateAsync(v).catch(() => undefined))} noValidate>
          <FormSection title="Change password" description="At least 10 characters with uppercase, lowercase and a number.">
            <FormField label="Current password" error={errors.currentPassword?.message} required>
              <PasswordInput autoComplete="current-password" {...register('currentPassword')} />
            </FormField>
            <FormField label="New password" error={errors.newPassword?.message} required>
              <PasswordInput autoComplete="new-password" {...register('newPassword')} />
            </FormField>
            <FormField label="Confirm new password" error={errors.confirmPassword?.message} required>
              <PasswordInput autoComplete="new-password" {...register('confirmPassword')} />
            </FormField>
            <Button type="submit" variant="brand" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : <KeyRound />} Update password
            </Button>
          </FormSection>
        </form>
      </div>
    </>
  );
}
