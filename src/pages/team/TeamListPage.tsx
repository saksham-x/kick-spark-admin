import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpDown, MoreHorizontal, Pencil, Plus, Star, Trash2, UserCheck, UserX, Users } from 'lucide-react';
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
import { teamApi } from '@/lib/resources';
import type { TeamMember } from '@/types';

const DEFAULTS = { sort: 'order', order: 'asc' as const, filters: { active: 'all' } };

export default function TeamListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const table = useTableState(DEFAULTS);
  const [toDelete, setToDelete] = useState<TeamMember | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  const params = { page: table.page, limit: table.limit, search: table.search, sort: table.sort, order: table.order, ...table.filters };
  const query = useQuery({ queryKey: ['team', params], queryFn: () => teamApi.list(params), placeholderData: keepPreviousData });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['team'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<TeamMember> }) => teamApi.update(id, body),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => teamApi.remove(id),
    onSuccess: () => {
      toast.success('Team member deleted');
      setToDelete(null);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const filtered = table.search || table.filters.active !== 'all';

  return (
    <>
      <PageHeader
        title="Team Members"
        description="People shown on the Our Team page. Only active members are public."
        actions={
          <>
            <Button variant="outline" onClick={() => setReorderOpen(true)}>
              <ArrowUpDown /> Reorder
            </Button>
            <Button asChild variant="brand">
              <Link to="/team/new">
                <Plus /> Add member
              </Link>
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <Toolbar>
          <SearchInput value={table.search} onChange={(search) => table.update({ search })} placeholder="Search by name, role or email" />
          <FieldSelect
            aria-label="Filter by status"
            className="w-40 sm:ml-auto"
            value={table.filters.active!}
            onChange={(active) => table.update({ active: active === 'all' ? undefined : active })}
            options={[
              { value: 'all', label: 'All members' },
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ]}
          />
        </Toolbar>

        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !query.isPending && query.data.items.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? 'No members match your filters' : 'No team members yet'}
            description={filtered ? 'Try a different search or filter.' : 'Add team members to introduce the people behind KickSpark.'}
            action={
              !filtered && (
                <Button asChild variant="brand">
                  <Link to="/team/new">
                    <Plus /> Add member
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
                <SortableHead label="Name" field="fullName" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <SortableHead label="Designation" field="designation" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <TableHead>Status</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isPending ? (
                <TableSkeletonRows cols={6} />
              ) : (
                query.data.items.map((m) => (
                  <TableRow key={m._id}>
                    <TableCell className="text-muted-foreground tabular-nums">{m.order + 1}</TableCell>
                    <TableCell>
                      <Link to={`/team/${m._id}`} className="flex items-center gap-3 font-medium hover:underline">
                        {m.profileImage ? (
                          <img src={m.profileImage} alt="" className="size-9 rounded-full object-cover" />
                        ) : (
                          <span className="flex size-9 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                            {m.fullName.charAt(0)}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate">{m.fullName}</span>
                          {m.email && <span className="block truncate text-xs font-normal text-muted-foreground">{m.email}</span>}
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{m.designation}</TableCell>
                    <TableCell>
                      <StatusBadge status={m.isActive ? 'active' : 'inactive'} />
                    </TableCell>
                    <TableCell>
                      {m.isFeatured ? <Star className="size-4 fill-brand text-brand" aria-label="Featured" /> : <span className="text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.fullName}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => navigate(`/team/${m._id}`)}>
                            <Pencil /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => update.mutate({ id: m._id, body: { isActive: !m.isActive } })}>
                            {m.isActive ? <UserX /> : <UserCheck />} {m.isActive ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => update.mutate({ id: m._id, body: { isFeatured: !m.isFeatured } })}>
                            <Star /> {m.isFeatured ? 'Remove from featured' : 'Mark as featured'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(m)}>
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

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete team member?"
        description={
          <>
            <strong>{toDelete?.fullName}</strong> will be permanently deleted. Consider deactivating instead if they may return.
          </>
        }
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete._id)}
      />

      <ReorderDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        title="Reorder team members"
        queryKey={['team']}
        fetchItems={async () =>
          (await teamApi.list({ limit: 100, sort: 'order', order: 'asc' })).items.map((m) => ({ id: m._id, label: m.fullName, sublabel: m.designation }))
        }
        onSave={teamApi.reorder}
        onSaved={invalidate}
      />
    </>
  );
}
