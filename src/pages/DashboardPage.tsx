import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FileText, HelpCircle, Inbox, Mail, Plus, Users, Wrench, type LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState, ErrorState } from '@/components/common/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { dashboardApi } from '@/lib/resources';
import { formatDateTime } from '@/lib/utils';

function StatCard({ label, value, detail, icon: Icon, to }: { label: string; value: number; detail?: string; icon: LucideIcon; to: string }) {
  return (
    <Link to={to} className="group rounded-lg border bg-card p-5 shadow-xs transition-colors hover:border-brand/60">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground group-hover:text-brand" aria-hidden="true" />
      </div>
      <p className="mt-2 font-display text-3xl font-bold tabular-nums">{value}</p>
      {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
    </Link>
  );
}

const TYPE_LINKS: Record<string, (id: string) => string> = {
  service: (id) => `/services/${id}`,
  blog: (id) => `/blog/${id}`,
  team: (id) => `/team/${id}`,
  faq: () => '/faqs',
};

const TYPE_LABELS: Record<string, string> = { service: 'Service', blog: 'Blog post', team: 'Team member', faq: 'FAQ' };

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get });

  return (
    <>
      <PageHeader
        title={`Welcome back${user ? `, ${user.name.split(' ')[0]}` : ''}`}
        description="An overview of your website content and incoming enquiries."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/blog/new">
                <Plus /> New blog post
              </Link>
            </Button>
            <Button asChild variant="brand">
              <Link to="/services/new">
                <Plus /> New service
              </Link>
            </Button>
          </>
        }
      />

      {isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Card>
      ) : (
        <>
          <section aria-label="Statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isPending ? (
              Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-[118px]" />)
            ) : (
              <>
                <StatCard label="Total services" value={data.stats.totalServices} detail={`${data.stats.publishedServices} published`} icon={Wrench} to="/services" />
                <StatCard label="Published services" value={data.stats.publishedServices} icon={Wrench} to="/services?status=published" />
                <StatCard label="Total blog posts" value={data.stats.totalPosts} icon={FileText} to="/blog" />
                <StatCard
                  label="Published posts"
                  value={data.stats.publishedPosts}
                  detail={`${data.stats.draftPosts} draft${data.stats.draftPosts === 1 ? '' : 's'}`}
                  icon={FileText}
                  to="/blog?status=published"
                />
                <StatCard label="Draft posts" value={data.stats.draftPosts} icon={FileText} to="/blog?status=draft" />
                <StatCard
                  label="Team members"
                  value={data.stats.totalTeamMembers}
                  detail={`${data.stats.activeTeamMembers} active`}
                  icon={Users}
                  to="/team"
                />
                <StatCard label="Active FAQs" value={data.stats.activeFaqs} detail={`${data.stats.totalFaqs} total`} icon={HelpCircle} to="/faqs" />
                <StatCard
                  label="Enquiries"
                  value={data.stats.totalEnquiries}
                  detail={`${data.stats.unreadEnquiries} unread`}
                  icon={Inbox}
                  to="/enquiries"
                />
              </>
            )}
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Recent enquiries</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/enquiries">
                    View all <ArrowRight />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {isPending ? (
                  <div className="space-y-3 p-5 pt-0">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-12" />
                    ))}
                  </div>
                ) : data.recentEnquiries.length === 0 ? (
                  <EmptyState icon={Mail} title="No enquiries yet" description="Messages sent from the website contact form will appear here." />
                ) : (
                  <ul className="divide-y border-t">
                    {data.recentEnquiries.map((e) => (
                      <li key={e._id}>
                        <Link to={`/enquiries?open=${e._id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-muted/40">
                          <span className={`mt-1.5 size-2 shrink-0 rounded-full ${e.isRead ? 'bg-transparent' : 'bg-brand'}`} aria-hidden="true" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {e.fullName} <span className="font-normal text-muted-foreground">· {e.subject}</span>
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {e.interestedService || 'General enquiry'} · {formatDateTime(e.createdAt)}
                            </p>
                          </div>
                          {!e.isRead && <Badge variant="warning">New</Badge>}
                          {e.isReplied && <Badge variant="success">Replied</Badge>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Recently updated</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {isPending ? (
                  <div className="space-y-3 p-5 pt-0">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10" />
                    ))}
                  </div>
                ) : data.recentlyUpdated.length === 0 ? (
                  <EmptyState title="Nothing here yet" description="Content you create or edit will appear here." />
                ) : (
                  <ul className="divide-y border-t">
                    {data.recentlyUpdated.map((item) => (
                      <li key={`${item.type}-${item.id}`}>
                        <Link to={TYPE_LINKS[item.type]!(item.id)} className="flex items-center gap-3 px-5 py-2.5 hover:bg-muted/40">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{item.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {TYPE_LABELS[item.type]} · {formatDateTime(item.updatedAt)}
                            </p>
                          </div>
                          {item.status && <StatusBadge status={item.status} />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to="/team/new">
                  <Plus /> Add team member
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/faqs?new=1">
                  <Plus /> Add FAQ
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/about">Edit About page</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/contact-settings">Update contact details</Link>
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
