import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form';
import { FormField, FormSection } from '@/components/common/FormField';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface SeoSectionProps<T extends FieldValues> {
  register: UseFormRegister<T>;
  errors?: FieldErrors<{ title: string; description: string }>;
}

/** SEO title/description fields for any form with a `seo` object. */
export function SeoSection<T extends FieldValues>({ register, errors }: SeoSectionProps<T>) {
  return (
    <FormSection title="SEO" description="Leave blank to fall back to the title and summary.">
      <FormField label="SEO title" error={errors?.title?.message} hint="Up to 70 characters.">
        <Input maxLength={70} {...register('seo.title' as Path<T>)} />
      </FormField>
      <FormField label="SEO description" error={errors?.description?.message} hint="Up to 170 characters.">
        <Textarea rows={3} maxLength={170} {...register('seo.description' as Path<T>)} />
      </FormField>
    </FormSection>
  );
}
