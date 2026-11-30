import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { z } from 'zod';
import { FormField } from '@/components/common/FormField';
import { Logo } from '@/components/common/Logo';
import { PasswordInput } from '@/components/common/PasswordInput';
import { FullPageLoader } from '@/components/layout/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { login, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  if (status === 'loading') return <FullPageLoader />;
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  if (status === 'authenticated') return <Navigate to={from} replace />;

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      await login(values.email, values.password);
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to sign in.'));
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1120] p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
          aria-hidden="true"
        />
        <Logo variant="dark" className="relative h-10" />
        <div className="relative max-w-md">
          <p className="font-display text-3xl leading-tight font-bold">
            Manage your website content <span className="text-brand">in one place.</span>
          </p>
          <p className="mt-4 text-slate-400">Services, team, blog, FAQs and enquiries for the KickSpark Technologies website.</p>
        </div>
        <p className="relative text-xs text-slate-500">Authorised administrators only.</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo variant="light" className="h-9 dark:hidden" />
            <Logo variant="dark" className="hidden h-9 dark:block" />
          </div>
          <div className="mb-6">
            <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Lock className="size-5" />
            </div>
            <h1 className="font-display text-2xl font-bold">Sign in to the dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">Use the administrator account provisioned for you.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {formError && (
              <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </div>
            )}
            <FormField label="Email" error={errors.email?.message} required>
              <Input type="email" autoComplete="username" autoFocus {...register('email')} />
            </FormField>
            <FormField label="Password" error={errors.password?.message} required>
              <PasswordInput autoComplete="current-password" {...register('password')} />
            </FormField>
            <Button type="submit" variant="brand" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Sign in
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
