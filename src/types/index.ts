export type Status = 'draft' | 'published';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  code?: string;
  errors?: Array<{ path: string; message: string }> | { field?: string; references?: MediaReference[]; [key: string]: unknown };
}

export interface Seo {
  title: string;
  description: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  lastLoginAt: string | null;
  createdAt?: string;
}

export interface AuthPayload {
  accessToken: string;
  expiresIn: number;
  user: User;
}

interface Timestamps {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface About extends Timestamps {
  pageTitle: string;
  subtitle: string;
  description: string;
  mission: string;
  vision: string;
  coreValues: Array<{ title: string; description: string }>;
  companyImage: string;
  companyImageAlt: string;
  homeIntro: string;
  seo: Seo;
}

export interface Service extends Timestamps {
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription?: string;
  icon: string;
  featuredImage: string;
  features: string[];
  benefits: string[];
  order: number;
  isFeatured: boolean;
  status: Status;
  seo: Seo;
}

export interface TeamMember extends Timestamps {
  fullName: string;
  designation: string;
  bio: string;
  profileImage: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  order: number;
  isFeatured: boolean;
  isActive: boolean;
}

export interface BlogCategory extends Timestamps {
  name: string;
  slug: string;
  description: string;
  postCount?: number;
}

export interface BlogPost extends Timestamps {
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  featuredImage: string;
  authorName: string;
  category: Pick<BlogCategory, '_id' | 'name' | 'slug'> | null;
  tags: string[];
  status: Status;
  isFeatured: boolean;
  publishedAt: string | null;
  readingTime: number;
  seo: Seo;
}

export interface Faq extends Timestamps {
  question: string;
  answer: string;
  category: string;
  order: number;
  isActive: boolean;
}

export interface ContactSettings extends Timestamps {
  email: string;
  phone: string;
  alternativePhone: string;
  address: string;
  businessHours: string;
  googleMapsUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  whatsappNumber: string;
}

export interface Enquiry extends Timestamps {
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  interestedService: string;
  subject: string;
  message: string;
  isRead: boolean;
  isReplied: boolean;
  repliedAt: string | null;
  isArchived: boolean;
}

export interface Media extends Timestamps {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  alt: string;
  url: string;
}

export interface MediaReference {
  type: 'service' | 'team' | 'blog' | 'about';
  id: string;
  title: string;
}

export interface DashboardData {
  stats: {
    totalServices: number;
    publishedServices: number;
    totalPosts: number;
    publishedPosts: number;
    draftPosts: number;
    totalTeamMembers: number;
    activeTeamMembers: number;
    totalFaqs: number;
    activeFaqs: number;
    totalEnquiries: number;
    unreadEnquiries: number;
  };
  recentEnquiries: Array<Pick<Enquiry, '_id' | 'fullName' | 'email' | 'subject' | 'interestedService' | 'isRead' | 'isReplied' | 'createdAt'>>;
  recentlyUpdated: Array<{ type: 'service' | 'blog' | 'team' | 'faq'; id: string; title: string; status?: string; updatedAt: string }>;
}

export type ListParams = Record<string, string | number | boolean | undefined>;
