import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { FullPageLoader, ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import LoginPage from '@/pages/LoginPage';

// Route-level code splitting keeps the editor and heavy pages out of the initial bundle.
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ServicesListPage = lazy(() => import('@/pages/services/ServicesListPage'));
const ServiceFormPage = lazy(() => import('@/pages/services/ServiceFormPage'));
const TeamListPage = lazy(() => import('@/pages/team/TeamListPage'));
const TeamFormPage = lazy(() => import('@/pages/team/TeamFormPage'));
const BlogListPage = lazy(() => import('@/pages/blog/BlogListPage'));
const BlogFormPage = lazy(() => import('@/pages/blog/BlogFormPage'));
const FaqsPage = lazy(() => import('@/pages/faqs/FaqsPage'));
const ContactSettingsPage = lazy(() => import('@/pages/ContactSettingsPage'));
const EnquiriesPage = lazy(() => import('@/pages/enquiries/EnquiriesPage'));
const AccountPage = lazy(() => import('@/pages/AccountPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => {
        const status = error instanceof AxiosError ? error.response?.status : undefined;
        if (status && status >= 400 && status < 500) return false;
        return count < 2;
      },
    },
  },
});

const page = (node: ReactNode) => <Suspense fallback={<FullPageLoader />}>{node}</Suspense>;

function Root() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: page(<DashboardPage />) },
              { path: 'about', element: page(<AboutPage />) },
              { path: 'services', element: page(<ServicesListPage />) },
              { path: 'services/new', element: page(<ServiceFormPage />) },
              { path: 'services/:id', element: page(<ServiceFormPage key="edit" />) },
              { path: 'team', element: page(<TeamListPage />) },
              { path: 'team/new', element: page(<TeamFormPage />) },
              { path: 'team/:id', element: page(<TeamFormPage key="edit" />) },
              { path: 'blog', element: page(<BlogListPage />) },
              { path: 'blog/new', element: page(<BlogFormPage />) },
              { path: 'blog/:id', element: page(<BlogFormPage key="edit" />) },
              { path: 'faqs', element: page(<FaqsPage />) },
              { path: 'contact-settings', element: page(<ContactSettingsPage />) },
              { path: 'enquiries', element: page(<EnquiriesPage />) },
              { path: 'account', element: page(<AccountPage />) },
              { path: '*', element: page(<NotFoundPage />) },
            ],
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
