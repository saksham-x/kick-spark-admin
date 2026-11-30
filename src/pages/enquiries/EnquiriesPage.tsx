import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, CheckCheck, Inbox, Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination, SearchInput, SortableHead, Toolbar } from '@/components/common/DataTableToolbar';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, TableSkeletonRows } from '@/components/common/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTableState } from '@/hooks/useTableState';
import { getErrorMessage } from '@/lib/api';
import { enquiriesApi } from '@/lib/resources';
import { cn, formatDateTime } from '@/lib/utils';
import type { Enquiry } from '@/types';

const DEFAULTS = { sort: 'createdAt', order: 'desc' as const, filters: { status: 'all' } };
type Patch = Partial<Pick<Enquiry, 'isRead' | 'isReplied' | 'isArchived'>>;

function EnquiryDetail({
  enquiry,
  onUpdate,
  onDelete,
  pending,
}: {
  enquiry: Enquiry;
  onUpdate: (patch: Patch) => void;
  onDelete: () => void;
  pending: boolean;
}) {
  const replyHref = `mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.subject}`)}`;
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Email</dt>
          <dd>
            <a href={`mailto:${enquiry.email}`} className="font-medium hover:underline">
              {enquiry.email}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Phone</dt>
          <dd className="font-medium">{enquiry.phone ? <a href={`tel:${enquiry.phone}`}>{enquiry.phone}</a> : '-'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Company</dt>
          <dd className="font-medium">{enquiry.companyName || '-'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Interested in</dt>
          <dd className="font-medium">{enquiry.interestedService || '-'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Received</dt>
          <dd className="font-medium">{formatDateTime(enquiry.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Replied</dt>
          <dd className="font-medium">{enquiry.repliedAt ? formatDateTime(enquiry.repliedAt) : 'Not yet'}</dd>
        </div>
      </dl>
      <div>
        <p className="mb-1 text-xs text-muted-foreground">Message</p>
        {/* Rendered as text: enquiry content is untrusted user input. */}
        <p className="rounded-md border bg-muted/40 p-4 text-sm whitespace-pre-wrap">{enquiry.message}</p>
      </div>
      <div className="flex flex-wrap gap-2 border-t pt-4">
        <Button asChild variant="brand" size="sm">
          <a href={replyHref}>
            <Reply /> Reply by email
          </a>
        </Button>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => onUpdate({ isReplied: !enquiry.isReplied })}>
          <CheckCheck /> {enquiry.isReplied ? 'Mark as not replied' : 'Mark as replied'}
        </Button>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => onUpdate({ isRead: !enquiry.isRead })}>
          {enquiry.isRead ? <Mail /> : <MailOpen />} {enquiry.isRead ? 'Mark as unread' : 'Mark as read'}
        </Button>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => onUpdate({ isArchived: !enquiry.isArchived })}>
          {enquiry.isArchived ? <ArchiveRestore /> : <Archive />} {enquiry.isArchived ? 'Restore' : 'Archive'}
        </Button>
        <Button variant="ghost" size="sm" className="text-destructive sm:ml-auto" onClick={onDelete}>
          <Trash2 /> Delete
        </Button>
      </div>
    </div>
  );
}

export default function EnquiriesPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const table = useTableState(DEFAULTS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);

  // Deep link from the dashboard: /enquiries?open=<id>
  useEffect(() => {
    const id = searchParams.get('open');
    if (id) {
      setOpenId(id);
      setSearchParams((p) => {
        p.delete('open');
        return p;
      }, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = { page: table.page, limit: table.limit, search: table.search, sort: table.sort, order: table.order, ...table.filters };
  const query = useQuery({ queryKey: ['enquiries', params], queryFn: () => enquiriesApi.list(params), placeholderData: keepPreviousData });
  const detail = useQuery({ queryKey: ['enquiries', 'detail', openId], queryFn: () => enquiriesApi.get(openId!), enabled: !!openId });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['enquiries'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Patch }) => enquiriesApi.update(id, patch),
    onSuccess: (res, { patch }) => {
      queryClient.setQueryData(['enquiries', 'detail', res.data._id], res.data);
      if (!('isRead' in patch && Object.keys(patch).length === 1 && patch.isRead)) toast.success(res.message);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  // Opening an unread enquiry marks it as read.
  useEffect(() => {
    if (detail.data && !detail.data.isRead && !update.isPending) {
      update.mutate({ id: detail.data._id, patch: { isRead: true } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per loaded enquiry
  }, [detail.data?._id, detail.data?.isRead]);

  const remove = useMutation({
    mutationFn: (id: string) => enquiriesApi.remove(id),
    onSuccess: () => {
      toast.success('Enquiry deleted');
      setToDelete(null);
      setOpenId(null);
      invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const status = table.filters.status!;

  return (
    <>
      <PageHeader title="Contact Enquiries" description="Messages submitted through the website contact form." />

      <Tabs value={status} onValueChange={(v) => table.update({ status: v === 'all' ? undefined : v })} className="mb-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">Inbox</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="read">Read</TabsTrigger>
          <TabsTrigger value="replied">Replied</TabsTrigger>
          <TabsTrigger value="archived">Archived</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="overflow-hidden">
        <Toolbar>
          <SearchInput value={table.search} onChange={(search) => table.update({ search })} placeholder="Search name, email, subject, company" />
        </Toolbar>

        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !query.isPending && query.data.items.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={table.search ? 'No enquiries match your search' : 'No enquiries here'}
            description={table.search ? 'Try a different search term.' : 'New messages from the contact form will appear here.'}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortableHead label="From" field="fullName" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <SortableHead label="Subject" field="subject" sort={table.sort} order={table.order} onSort={table.toggleSort} />
                <TableHead>Status</TableHead>
                <SortableHead label="Received" field="createdAt" sort={table.sort} order={table.order} onSort={table.toggleSort} />
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isPending ? (
                <TableSkeletonRows cols={4} />
              ) : (
                query.data.items.map((e) => (
                  <TableRow key={e._id} className="cursor-pointer" onClick={() => setOpenId(e._id)}>
                    <TableCell>
                      <button
                        type="button"
                        className={cn('flex items-center gap-2 text-left', !e.isRead && 'font-semibold')}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setOpenId(e._id);
                        }}
                      >
                        <span className={cn('size-2 shrink-0 rounded-full', e.isRead ? 'bg-transparent' : 'bg-brand')} aria-hidden="true" />
                        <span>
                          <span className="block">{e.fullName}</span>
                          <span className="block text-xs font-normal text-muted-foreground">{e.email}</span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="max-w-sm">
                      <p className={cn('truncate', !e.isRead && 'font-semibold')}>{e.subject}</p>
                      <p className="truncate text-xs text-muted-foreground">{e.interestedService || 'General enquiry'}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {!e.isRead && <Badge variant="warning">Unread</Badge>}
                        {e.isReplied && <Badge variant="success">Replied</Badge>}
                        {e.isArchived && <Badge variant="secondary">Archived</Badge>}
                        {e.isRead && !e.isReplied && !e.isArchived && <Badge variant="outline">Read</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(e.createdAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
        <Pagination meta={query.data?.meta} onPageChange={table.setPage} />
      </Card>

      <Dialog open={openId !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail.data?.subject ?? 'Enquiry'}</DialogTitle>
            <DialogDescription>{detail.data ? `From ${detail.data.fullName}` : 'Loading…'}</DialogDescription>
          </DialogHeader>
          {detail.isError ? (
            <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
          ) : detail.data ? (
            <EnquiryDetail
              enquiry={detail.data}
              pending={update.isPending}
              onUpdate={(patch) => update.mutate({ id: detail.data._id, patch })}
              onDelete={() => setToDelete(detail.data._id)}
            />
          ) : (
            <div className="h-48 animate-pulse rounded-md bg-muted" />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete enquiry?"
        description="This enquiry will be permanently deleted. Archive it instead if you may need it later."
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </>
  );
}
