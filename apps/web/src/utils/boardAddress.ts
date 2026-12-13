import { toFilterSet, type FilterSet } from '@/utils/filters';
import type { WorkItemsView } from '@/utils/viewTypes';

// The work items board keeps its ad-hoc filters and its layout in the query string of
// its address, so a copied link opens the board filtered and laid out as its sender
// saw it. The saved view is already in the path (see viewPath).
const FILTERS_PARAM = 'filters';
const LAYOUT_PARAM = 'layout';

const WORK_ITEMS_VIEWS: readonly WorkItemsView[] = ['kanban', 'table', 'timeline', 'calendar'];

export function isWorkItemsView(value: unknown): value is WorkItemsView {
  return (WORK_ITEMS_VIEWS as readonly unknown[]).includes(value);
}

export interface BoardAddress {
  filters: FilterSet;
  // null when the address names no layout the board knows: the tab's own layout applies.
  layout: WorkItemsView | null;
}

// What an address asks the board to show, or null for an address that carries neither
// parameter, where the tab's stored state applies. An address that names a layout but no
// filters means a board without ad-hoc filters. Filters a hand edit left unreadable read
// as none, and conditions the board cannot read are dropped (see toFilterSet).
export function readBoardAddress(search: string): BoardAddress | null {
  const params = new URLSearchParams(search);
  const rawFilters = params.get(FILTERS_PARAM);
  const rawLayout = params.get(LAYOUT_PARAM);
  if (rawFilters == null && rawLayout == null) return null;
  return {
    filters: rawFilters == null ? { conditions: [] } : parseFilters(rawFilters),
    layout: isWorkItemsView(rawLayout) ? rawLayout : null,
  };
}

function parseFilters(raw: string): FilterSet {
  try {
    return toFilterSet(JSON.parse(raw));
  } catch {
    return { conditions: [] };
  }
}

// The query string, without its leading "?", that holds the board's ad-hoc filters and
// layout, with the address's other parameters kept. Condition ids only key React lists,
// so they are written short.
export function boardAddressSearch(
  currentSearch: string,
  filters: FilterSet,
  layout: WorkItemsView,
): string {
  const params = new URLSearchParams(currentSearch);
  if (filters.conditions.length > 0) {
    params.set(
      FILTERS_PARAM,
      JSON.stringify({
        ...(filters.match === 'any' && { match: 'any' }),
        conditions: filters.conditions.map((condition, index) => ({
          ...condition,
          id: `c${index}`,
        })),
      }),
    );
  } else {
    params.delete(FILTERS_PARAM);
  }
  params.set(LAYOUT_PARAM, layout);
  return params.toString();
}
