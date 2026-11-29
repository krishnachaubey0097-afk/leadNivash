import type { BuyerItem } from '../../lib/api/buyers';
import type { PropertyItem } from '../../lib/api/properties';

export type BuyerSortOption = 'newest' | 'urgency' | 'budget_desc' | 'budget_asc';

export interface BuyerFilterCriteria {
  filterUrgency: 'all' | 'hot' | 'warm' | 'cold';
  searchQuery: string;
  selectedType: string;
  minBudgetLakhs: string;
  maxBudgetLakhs: string;
  selectedLocality: string;
  selectedStatus: string;
  sortBy: BuyerSortOption;
}

export const BUYER_URGENCY_CHIPS: Array<{
  label: string;
  value: 'all' | 'hot' | 'warm' | 'cold';
}> = [
  { label: 'All', value: 'all' },
  { label: 'Immediate', value: 'hot' },
  { label: 'This month', value: 'warm' },
  { label: 'Flexible', value: 'cold' },
];

export const BUYER_SORT_LABELS: Record<BuyerSortOption, string> = {
  newest: 'Newest ▾',
  urgency: 'Urgency: Highest ▾',
  budget_desc: 'Budget: High to Low ▾',
  budget_asc: 'Budget: Low to High ▾',
};

export function maskPhoneDisplay(phone?: string): string {
  if (!phone) return '—';
  const clean = phone.trim();
  if (clean.length <= 5) return '•••••';
  return `${clean.slice(0, 5)} •••••`;
}

export function countMatchingPropertiesForBuyer(
  buyer: BuyerItem,
  properties: PropertyItem[]
): number {
  if (properties.length === 0) return 0;
  return properties.filter((p) => {
    if (p.status !== 'available') return false;
    const pLoc = (p.locality || '').toLowerCase();
    const hasLocMatch = buyer.localities?.some((loc) => {
      const l = typeof loc === 'string' ? loc.toLowerCase() : loc.display.toLowerCase();
      return pLoc.includes(l) || l.includes(pLoc);
    });
    const hasTypeMatch = buyer.types?.some(
      (t) => t.toLowerCase() === (p.type || '').toLowerCase()
    );
    return Boolean(hasLocMatch || hasTypeMatch);
  }).length;
}

export function filterAndSortBuyers(
  buyers: BuyerItem[],
  criteria: BuyerFilterCriteria
): BuyerItem[] {
  const filtered = buyers.filter((b) => {
    if (criteria.filterUrgency !== 'all' && b.urgency !== criteria.filterUrgency) {
      return false;
    }

    if (criteria.searchQuery.trim()) {
      const q = criteria.searchQuery.toLowerCase().trim();
      const matchesName = (b.name || '').toLowerCase().includes(q);
      const matchesPhone = (b.phone || '').includes(q);
      const matchesType = (b.types || []).some((t) => t.toLowerCase().includes(q));
      const matchesLocality = (b.localities || []).some((loc) =>
        typeof loc === 'string'
          ? loc.toLowerCase().includes(q)
          : loc.display?.toLowerCase().includes(q)
      );
      const matchesNotes = (b.notes || '').toLowerCase().includes(q);
      if (!matchesName && !matchesPhone && !matchesType && !matchesLocality && !matchesNotes) {
        return false;
      }
    }

    if (criteria.selectedType !== 'all') {
      const matchesType = (b.types || []).some((t) =>
        t.toLowerCase().includes(criteria.selectedType.toLowerCase())
      );
      if (!matchesType) return false;
    }

    if (criteria.minBudgetLakhs) {
      const minPaise = parseFloat(criteria.minBudgetLakhs) * 100000 * 100;
      if ((b.budget?.maxPaise || 0) < minPaise) return false;
    }
    if (criteria.maxBudgetLakhs) {
      const maxPaise = parseFloat(criteria.maxBudgetLakhs) * 100000 * 100;
      if ((b.budget?.minPaise || b.budget?.maxPaise || 0) > maxPaise) return false;
    }

    if (criteria.selectedLocality.trim()) {
      const locQ = criteria.selectedLocality.toLowerCase().trim();
      const matchesLocality = (b.localities || []).some((loc) =>
        typeof loc === 'string'
          ? loc.toLowerCase().includes(locQ)
          : loc.display?.toLowerCase().includes(locQ)
      );
      if (!matchesLocality) return false;
    }

    if (criteria.selectedStatus !== 'all' && b.status !== criteria.selectedStatus) {
      return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    if (criteria.sortBy === 'urgency') {
      const weight = { hot: 3, warm: 2, cold: 1 };
      const wA = weight[a.urgency || 'warm'] || 2;
      const wB = weight[b.urgency || 'warm'] || 2;
      if (wB !== wA) return wB - wA;
    }
    if (criteria.sortBy === 'budget_desc') {
      return (b.budget?.maxPaise || 0) - (a.budget?.maxPaise || 0);
    }
    if (criteria.sortBy === 'budget_asc') {
      return (a.budget?.maxPaise || 0) - (b.budget?.maxPaise || 0);
    }
    const dateA = new Date(a.createdAt || a.updatedAt || 0).getTime();
    const dateB = new Date(b.createdAt || b.updatedAt || 0).getTime();
    return dateB - dateA;
  });
}

export interface UnifiedInquiryRow {
  id: string;
  source: 'flyer' | 'quick_chat' | 'lead_form';
  clientName: string;
  clientPhone: string;
  requirement: string;
  budgetPaise: number;
  budgetLabel: string;
  locality: string;
  receivedAt: string;
  urgency: 'hot' | 'warm' | 'cold';
  status: 'new' | 'contacted' | 'closed';
  message?: string;
  buyerId?: string;
  propertyId?: string;
}

export function formatBuyerLocalities(buyer: BuyerItem): string {
  if (buyer.anyLocality) return 'Any locality';
  if (!buyer.localities || buyer.localities.length === 0) return '-';
  return buyer.localities
    .map((loc) => (typeof loc === 'string' ? loc : loc.display))
    .filter(Boolean)
    .join(', ');
}

export function formatBuyerUrgencyLabel(urgency?: BuyerItem['urgency']): string {
  if (urgency === 'hot') return 'Immediate';
  if (urgency === 'warm') return 'This month';
  if (urgency === 'cold') return 'Flexible';
  return '-';
}
