import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FileText,
  HelpCircle,
  Inbox,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Phone,
  Sun,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { dashboardApi } from '@/lib/resources';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/about', label: 'About Us', icon: Info },
  { to: '/services', label: 'Services', icon: Wrench },
  { to: '/team', label: 'Team Members', icon: Users },
  { to: '/blog', label: 'Blog Posts', icon: FileText },
  { to: '/faqs', label: 'FAQs', icon: HelpCircle },
  { to: '/contact-settings', label: 'Contact Settings', icon: Phone },
  { to: '/enquiries', label: 'Contact Enquiries', icon: Inbox, badge: true },
  { to: '/account', label: 'Account Settings', icon: UserCog },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { logout } = useAuth();
  // Shares the dashboard query cache, so the unread badge stays in sync.
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get, staleTime: 60_000 });
  const unread = data?.stats.unreadEnquiries ?? 0;

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center px-5">
        <Logo variant="dark" className="h-8" />
      </div>
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-0.5">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-sidebar-accent text-white' : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-brand" aria-hidden="true" />}
                    <Icon className={cn('size-4', isActive ? 'text-brand' : 'text-sidebar-muted group-hover:text-sidebar-foreground')} />
                    <span className="flex-1">{label}</span>
                    {badge && unread > 0 && (
                      <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold text-brand-foreground" aria-label={`${unread} unread`}>
                        {unread}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white"
        >
          <LogOut className="size-4 text-sidebar-muted" /> Logout
        </button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-3 -right-12 text-white hover:bg-white/10"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X />
            </Button>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu />
          </Button>
          <div className="flex-1" />
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
          <div className="flex items-center gap-3 border-l pl-3">
            <div className="flex size-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-foreground" aria-hidden="true">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div className="hidden text-sm leading-tight sm:block">
              <p className="font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
