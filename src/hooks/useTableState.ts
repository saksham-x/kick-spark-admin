import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

export interface TableDefaults {
  sort: string;
  order: 'asc' | 'desc';
  limit?: number;
  filters?: Record<string, string>;
}

/**
 * Table state (page, search, sort, filters) stored in the URL so that views
 * survive reloads and can be shared or bookmarked.
 */
export function useTableState(defaults: TableDefaults) {
  const [params, setParams] = useSearchParams();

  const state = useMemo(() => {
    const filters: Record<string, string> = {};
    for (const key of Object.keys(defaults.filters ?? {})) {
      filters[key] = params.get(key) ?? defaults.filters![key]!;
    }
    return {
      page: Math.max(1, Number(params.get('page')) || 1),
      limit: defaults.limit ?? 10,
      search: params.get('search') ?? '',
      sort: params.get('sort') ?? defaults.sort,
      order: (params.get('order') as 'asc' | 'desc' | null) ?? defaults.order,
      filters,
    };
  }, [params, defaults.sort, defaults.order, defaults.limit, defaults.filters]);

  const update = useCallback(
    (changes: Record<string, string | number | undefined>, resetPage = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(changes)) {
            if (value === undefined || value === '') next.delete(key);
            else next.set(key, String(value));
          }
          if (resetPage && !('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const toggleSort = useCallback(
    (field: string) => {
      const order = state.sort === field && state.order === 'asc' ? 'desc' : 'asc';
      update({ sort: field, order });
    },
    [state.sort, state.order, update],
  );

  return { ...state, update, toggleSort, setPage: (page: number) => update({ page }, false) };
}
