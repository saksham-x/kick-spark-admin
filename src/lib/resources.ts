import { api } from './api';
import type {
  About,
  ApiResponse,
  BlogCategory,
  BlogPost,
  ContactSettings,
  DashboardData,
  Enquiry,
  Faq,
  ListParams,
  Media,
  Paginated,
  Service,
  TeamMember,
} from '@/types';

function cleanParams(params: ListParams = {}) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'all'));
}

async function getList<T>(url: string, params?: ListParams): Promise<Paginated<T>> {
  const { data } = await api.get<ApiResponse<T[]>>(url, { params: cleanParams(params) });
  return { items: data.data, meta: data.meta! };
}

/** Thin REST client for a collection endpoint. */
function collection<T, TInput = Partial<T>>(base: string) {
  return {
    list: (params?: ListParams) => getList<T>(base, params),
    get: async (id: string) => (await api.get<ApiResponse<T>>(`${base}/${id}`)).data.data,
    create: async (body: TInput) => (await api.post<ApiResponse<T>>(base, body)).data,
    update: async (id: string, body: Partial<TInput>) => (await api.patch<ApiResponse<T>>(`${base}/${id}`, body)).data,
    remove: async (id: string) => (await api.delete<ApiResponse<null>>(`${base}/${id}`)).data,
    reorder: async (ids: string[]) => (await api.patch<ApiResponse<null>>(`${base}/reorder`, { ids })).data,
  };
}

export const dashboardApi = {
  get: async () => (await api.get<ApiResponse<DashboardData>>('/admin/dashboard')).data.data,
};

export const aboutApi = {
  get: async () => (await api.get<ApiResponse<About>>('/admin/about')).data.data,
  update: async (body: Partial<About>) => (await api.patch<ApiResponse<About>>('/admin/about', body)).data,
};

export const servicesApi = collection<Service>('/admin/services');
export const teamApi = collection<TeamMember>('/admin/team');
export const faqsApi = {
  ...collection<Faq>('/admin/faqs'),
  categories: async () => (await api.get<ApiResponse<string[]>>('/admin/faqs/categories')).data.data,
};

export const blogApi = {
  ...collection<BlogPost, Record<string, unknown>>('/admin/blogs'),
  setStatus: async (id: string, status: 'draft' | 'published') =>
    (await api.patch<ApiResponse<BlogPost>>(`/admin/blogs/${id}/status`, { status })).data,
};

export const blogCategoriesApi = {
  list: async () => (await api.get<ApiResponse<BlogCategory[]>>('/admin/blog-categories')).data.data,
  create: async (body: Partial<BlogCategory>) => (await api.post<ApiResponse<BlogCategory>>('/admin/blog-categories', body)).data,
  update: async (id: string, body: Partial<BlogCategory>) =>
    (await api.patch<ApiResponse<BlogCategory>>(`/admin/blog-categories/${id}`, body)).data,
  remove: async (id: string) => (await api.delete<ApiResponse<null>>(`/admin/blog-categories/${id}`)).data,
};

export const contactSettingsApi = {
  get: async () => (await api.get<ApiResponse<ContactSettings>>('/admin/contact-settings')).data.data,
  update: async (body: Partial<ContactSettings>) =>
    (await api.patch<ApiResponse<ContactSettings>>('/admin/contact-settings', body)).data,
};

export const enquiriesApi = collection<Enquiry, Partial<Pick<Enquiry, 'isRead' | 'isReplied' | 'isArchived'>>>('/admin/contact-enquiries');

export const mediaApi = {
  list: (params?: ListParams) => getList<Media>('/admin/media', params),
  upload: async (file: File, alt = '', onProgress?: (percent: number) => void) => {
    const form = new FormData();
    form.append('alt', alt);
    form.append('file', file);
    const { data } = await api.post<ApiResponse<Media>>('/admin/media', form, {
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
    return data.data;
  },
  remove: async (id: string) => (await api.delete<ApiResponse<null>>(`/admin/media/${id}`)).data,
};
