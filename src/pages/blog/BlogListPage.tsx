import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, FileText, MoreHorizontal, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination, SearchInput, SortableHead, Toolbar } from '@/components/common/DataTableToolbar';
import { FieldSelect } from '@/components/common/FieldSelect';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState, ErrorState, TableSkeletonRows } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/api';
import { blogApi, blogCategoriesApi } from '@/lib/resources';
import { formatDate } from '@/lib/utils';
import type { BlogPost } from '@/types';
import { BlogCategoriesPanel } from './BlogCategoriesPanel';

const DEFAULTS = { sort: 'updatedAt', order: 'desc' as const, filters: { status: 'all', category: 'all' } };

export default function BlogListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const table = useTableState(DEFAULTS);
  const [toDelete, setToDelete] = useState<BlogPost | null>(null);

  const params = { page: table.page, limit: table.limit, search: table.search, sort: table.sort, order: table.order, ...table.filters };
  const query = useQuery({ queryKey: ['blogs', params], queryFn: () => blogApi.list(params), placeholderData: keepPreviousData });
  const categories = useQuery({ queryKey: ['blog-categories'], queryFn: blogCategoriesApi.list });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['blogs'] });
    void queryClient.invalidateQueries({ queryKey: ['blog-categories'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'draft' | 'published' }) => blogApi.setStatus(id, status),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const toggleFeatured = useMutation({
    mutationFn: (post: BlogPost) => blogApi.update(post._id, { isFeatured: !post.isFeatured }),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => blogApi.remove(id),
    onSuccess: () => {
      toast.success('Blog post deleted');
      setToDelete(null);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const filtered = table.search || table.filters.status !== 'all' || table.filters.category !== 'all';

  return (
    <>
      <PageHeader
        title="Blog Posts"
        description="Write, publish and organise articles."
        actions={
          <Button asChild variant="brand">
            <Link to="/blog/new">
              <Plus /> New post
            </Link>
          </Button>
        }
      />

      <Tabs defaultValue="posts">
        <TabsList>
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="posts">
          <Card className="overflow-hidden">
            <Toolbar>
              <SearchInput value={table.search} onChange={(search) => table.update({ search })} placeholder="Search title, excerpt, tags" />
              <div className="flex gap-2 sm:ml-auto">
                <FieldSelect
                  aria-label="Filter by status"
                  className="w-36"
                  value={table.filters.status!}
                  onChange={(status) => table.update({ status: status === 'all' ? undefined : status })}
                  options={[
                    { value: 'all', label: 'All statuses' },
                    { value: 'published', label: 'Published' },
                    { value: 'draft', label: 'Draft' },
                  ]}
                />
                <FieldSelect
                  aria-label="Filter by category"
                  className="w-44"
                  value={table.filters.category!}
                  onChange={(category) => table.update({ category: category === 'all' ? undefined : category })}
                  options={[{ value: 'all', label: 'All categories' }, ...(categories.data ?? []).map((c) => ({ value: c._id, label: c.name }))]}
                />
              </div>
            </Toolbar>

            {query.isError ? (
              <ErrorState error={query.error} onRetry={() => void query.refetch()} />
            ) : !query.isPending && query.data.items.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={filtered ? 'No posts match your filters' : 'No blog posts yet'}
                description={filtered ? 'Try a different search or filter.' : 'Write your first article to share insights with your audience.'}
                action={
                  !filtered && (
                    <Button asChild variant="brand">
                      <Link to="/blog/new">
                        <Plus /> New post
                      </Link>
                    </Button>
                  )
                }
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <SortableHead label="Title" field="title" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                    <TableHead>Category</TableHead>
                    <SortableHead label="Status" field="status" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                    <SortableHead label="Published" field="publishedAt" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                    <SortableHead label="Updated" field="updatedAt" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                    <TableHead className="w-12">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.isPending ? (
                    <TableSkeletonRows cols={6} />
                  ) : (
                    query.data.items.map((post) => (
                      <TableRow key={post._id}>
                        <TableCell className="max-w-md">
                          <Link to={`/blog/${post._id}`} className="block font-medium hover:underline">
                            <span className="flex items-center gap-1.5">
                              {post.isFeatured && <Star className="size-3.5 shrink-0 fill-brand text-brand" aria-label="Featured" />}
                              <span className="truncate">{post.title}</span>
                            </span>
                            <span className="block truncate text-xs font-normal text-muted-foreground">
                              {post.authorName} · {post.readingTime} min read
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{post.category?.name ?? '-'}</TableCell>
                        <TableCell>
                          <StatusBadge status={post.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(post.publishedAt)}</TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(post.updatedAt)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${post.title}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => navigate(`/blog/${post._id}`)}>
                                <Pencil /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setStatus.mutate({ id: post._id, status: post.status === 'published' ? 'draft' : 'published' })}
                              >
                                {post.status === 'published' ? <EyeOff /> : <Eye />}
                                {post.status === 'published' ? 'Unpublish' : 'Publish'}
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => toggleFeatured.mutate(post)}>
                                <Star /> {post.isFeatured ? 'Remove from featured' : 'Mark as featured'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(post)}>
                                <Trash2 /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
            <Pagination meta={query.data?.meta} onPageChange={table.setPage} />
          </Card>
        </TabsContent>

        <TabsContent value="categories">
          <BlogCategoriesPanel />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete blog post?"
        description={
          <>
            <strong>{toDelete?.title}</strong> will be permanently deleted. To hide it temporarily, unpublish it instead.
          </>
        }
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete._id)}
      />
    </>
  );
}
