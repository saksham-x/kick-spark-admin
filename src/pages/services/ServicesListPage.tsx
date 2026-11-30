import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpDown, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Star, Trash2, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination, SearchInput, SortableHead, Toolbar } from '@/components/common/DataTableToolbar';
import { FieldSelect } from '@/components/common/FieldSelect';
import { PageHeader } from '@/components/common/PageHeader';
import { ReorderDialog } from '@/components/common/ReorderDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState, ErrorState, TableSkeletonRows } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/api';
import { SERVICE_ICONS } from '@/lib/icons';
import { servicesApi } from '@/lib/resources';
import { formatDate } from '@/lib/utils';
import type { Service } from '@/types';

const DEFAULTS = { sort: 'order', order: 'asc' as const, filters: { status: 'all', featured: 'all' } };

export default function ServicesListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const table = useTableState(DEFAULTS);
  const [toDelete, setToDelete] = useState<Service | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  const params = { page: table.page, limit: table.limit, search: table.search, sort: table.sort, order: table.order, ...table.filters };
  const query = useQuery({ queryKey: ['services', params], queryFn: () => servicesApi.list(params), placeholderData: keepPreviousData });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['services'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<Service> }) => servicesApi.update(id, body),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => servicesApi.remove(id),
    onSuccess: () => {
      toast.success('Service deleted');
      setToDelete(null);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const filtered = table.search || table.filters.status !== 'all' || table.filters.featured !== 'all';

  return (
    <>
      <PageHeader
        title="Services"
        description="Manage the services shown on the website."
        actions={
          <>
            <Button variant="outline" onClick={() => setReorderOpen(true)}>
              <ArrowUpDown /> Reorder
            </Button>
            <Button asChild variant="brand">
              <Link to="/services/new">
                <Plus /> New service
              </Link>
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <Toolbar>
          <SearchInput value={table.search} onChange={(search) => table.update({ search })} placeholder="Search services" />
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
              aria-label="Filter by featured"
              className="w-36"
              value={table.filters.featured!}
              onChange={(featured) => table.update({ featured: featured === 'all' ? undefined : featured })}
              options={[
                { value: 'all', label: 'All' },
                { value: 'true', label: 'Featured' },
                { value: 'false', label: 'Not featured' },
              ]}
            />
          </div>
        </Toolbar>

        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !query.isPending && query.data.items.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={filtered ? 'No services match your filters' : 'No services yet'}
            description={filtered ? 'Try a different search or filter.' : 'Create your first service to show it on the website.'}
            action={
              !filtered && (
                <Button asChild variant="brand">
                  <Link to="/services/new">
                    <Plus /> New service
                  </Link>
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortableHead label="#" field="order" sort={table.sort} order={table.order} onSort={table.toggleSort} className="w-14" />
                <SortableHead label="Title" field="title" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <SortableHead label="Status" field="status" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <TableHead>Featured</TableHead>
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
                query.data.items.map((service) => {
                  const Icon = SERVICE_ICONS[service.icon]?.icon ?? Wrench;
                  return (
                    <TableRow key={service._id}>
                      <TableCell className="text-muted-foreground tabular-nums">{service.order + 1}</TableCell>
                      <TableCell>
                        <Link to={`/services/${service._id}`} className="flex items-center gap-3 font-medium hover:underline">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                            <Icon className="size-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate">{service.title}</span>
                            <span className="block truncate text-xs font-normal text-muted-foreground">/{service.slug}</span>
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={service.status} />
                      </TableCell>
                      <TableCell>
                        {service.isFeatured ? <Star className="size-4 fill-brand text-brand" aria-label="Featured" /> : <span className="text-muted-foreground">-</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(service.updatedAt)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${service.title}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => navigate(`/services/${service._id}`)}>
                              <Pencil /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                update.mutate({ id: service._id, body: { status: service.status === 'published' ? 'draft' : 'published' } })
                              }
                            >
                              {service.status === 'published' ? <EyeOff /> : <Eye />}
                              {service.status === 'published' ? 'Unpublish' : 'Publish'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => update.mutate({ id: service._id, body: { isFeatured: !service.isFeatured } })}>
                              <Star /> {service.isFeatured ? 'Remove from featured' : 'Mark as featured'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(service)}>
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
        <Pagination meta={query.data?.meta} onPageChange={table.setPage} />
      </Card>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete service?"
        description={
          <>
            <strong>{toDelete?.title}</strong> will be permanently deleted and removed from the website.
          </>
        }
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete._id)}
      />

      <ReorderDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        title="Reorder services"
        queryKey={['services']}
        fetchItems={async () =>
          (await servicesApi.list({ limit: 100, sort: 'order', order: 'asc' })).items.map((s) => ({ id: s._id, label: s.title, sublabel: s.status }))
        }
        onSave={servicesApi.reorder}
        onSaved={invalidate}
      />
    </>
  );
}
