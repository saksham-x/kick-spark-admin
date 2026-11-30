import { z } from 'zod';

/** Client-side validation mirrors the API rules; the API remains the source of truth. */

export const seoFields = z.object({
  title: z.string().trim().max(70, 'SEO title should be 70 characters or fewer'),
  description: z.string().trim().max(170, 'SEO description should be 170 characters or fewer'),
});

export const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Enter a valid URL starting with http:// or https://');

export const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address');

export const optionalPhone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === '' || /^[+()\d\s.-]{6,30}$/.test(v), 'Enter a valid phone number');

export const optionalSlug = z
  .string()
  .trim()
  .max(100)
  .refine((v) => v === '' || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), 'Use lowercase letters, numbers and hyphens only');

export const statusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
];
