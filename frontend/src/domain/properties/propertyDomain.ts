import type { BuyerItem } from '../../lib/api/buyers';
import type { PropertyItem } from '../../lib/api/properties';

export type PropertySortOption = 'newest' | 'price_asc' | 'price_desc' | 'size_desc' | 'size_asc';

export interface PropertyFilterCriteria {
  filterStatus: 'all' | 'available' | 'hold' | 'sold';
  searchQuery: string;
  selectedType: string;
  minPriceLakhs: string;
  maxPriceLakhs: string;
  minSize: string;
  maxSize: string;
  selectedLocality: string;
  sortOption: PropertySortOption;
}

export const PROPERTY_STATUS_FILTERS: Array<{
  label: string;
  value: 'all' | 'available' | 'hold' | 'sold';
}> = [
  { label: 'All', value: 'all' },
  { label: 'Available', value: 'available' },
  { label: 'On hold', value: 'hold' },
  { label: 'Sold', value: 'sold' },
];

export const PROPERTY_SORT_LABELS: Record<PropertySortOption, string> = {
  newest: 'Newest ▾',
  price_asc: 'Price: Low to High ▾',
  price_desc: 'Price: High to Low ▾',
  size_desc: 'Size: Large to Small ▾',
  size_asc: 'Size: Small to Large ▾',
};

export function countMatchingBuyersForProperty(
  prop: PropertyItem,
  buyers: BuyerItem[]
): number {
  if (buyers.length === 0) return 0;
  const pLoc = (prop.locality || '').toLowerCase();
  const pType = (prop.type || '').toLowerCase();

  return buyers.filter((b) => {
    if (b.status !== 'active') return false;
    const hasLocMatch = b.localities?.some((loc) => {
      const l = typeof loc === 'string' ? loc.toLowerCase() : loc.display.toLowerCase();
      return pLoc.includes(l) || l.includes(pLoc);
    });
    const hasTypeMatch = b.types?.some((t) => t.toLowerCase() === pType);
    return Boolean(hasLocMatch || hasTypeMatch);
  }).length;
}

export function filterAndSortProperties(
  properties: PropertyItem[],
  criteria: PropertyFilterCriteria
): PropertyItem[] {
  const list = properties.filter((p) => {
    if (criteria.filterStatus === 'available' && p.status !== 'available') return false;
    if (criteria.filterStatus === 'hold' && p.status !== 'hold') return false;
    if (criteria.filterStatus === 'sold' && p.status !== 'sold' && p.status !== 'rented') {
      return false;
    }

    if (criteria.searchQuery.trim()) {
      const q = criteria.searchQuery.toLowerCase().trim();
      const matchesLocality =
        (p.locality || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q);
      const matchesType =
        (p.type || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      const matchesId = p._id.toLowerCase().includes(q) || p._id.slice(-6).toLowerCase().includes(q);
      const matchesTitle = (p.title || '').toLowerCase().includes(q);

      if (!matchesLocality && !matchesType && !matchesId && !matchesTitle) {
        return false;
      }
    }

    if (criteria.selectedType !== 'all') {
      const pType = (p.type || '').toLowerCase();
      const pCat = (p.category || '').toLowerCase();
      if (!pType.includes(criteria.selectedType) && !pCat.includes(criteria.selectedType)) {
        return false;
      }
    }

    if (criteria.minPriceLakhs) {
      const minPaise = parseFloat(criteria.minPriceLakhs) * 100000 * 100;
      if (p.priceDemandPaise < minPaise) return false;
    }
    if (criteria.maxPriceLakhs) {
      const maxPaise = parseFloat(criteria.maxPriceLakhs) * 100000 * 100;
      if (p.priceDemandPaise > maxPaise) return false;
    }

    if (criteria.minSize && p.size?.value && p.size.value < parseFloat(criteria.minSize)) {
      return false;
    }
    if (criteria.maxSize && p.size?.value && p.size.value > parseFloat(criteria.maxSize)) {
      return false;
    }

    if (criteria.selectedLocality.trim()) {
      const loc = criteria.selectedLocality.toLowerCase().trim();
      const pLoc = `${p.locality || ''} ${p.city || ''}`.toLowerCase();
      if (!pLoc.includes(loc)) return false;
    }

    return true;
  });

  return list.sort((a, b) => {
    switch (criteria.sortOption) {
      case 'price_asc':
        return (a.priceDemandPaise || 0) - (b.priceDemandPaise || 0);
      case 'price_desc':
        return (b.priceDemandPaise || 0) - (a.priceDemandPaise || 0);
      case 'size_desc':
        return (b.size?.value || 0) - (a.size?.value || 0);
      case 'size_asc':
        return (a.size?.value || 0) - (b.size?.value || 0);
      case 'newest':
      default:
        return (
          new Date(b.createdAt || b.updatedAt || 0).getTime() -
          new Date(a.createdAt || a.updatedAt || 0).getTime()
        );
    }
  });
}

export function formatPropertySizeLabel(property: PropertyItem): string {
  const val = property.size?.value;
  const rawUnit = property.size?.unit || 'gaj';
  if (!val || val <= 0) return '-';
  const unitLabel = rawUnit.charAt(0).toUpperCase() + rawUnit.slice(1);
  return `${val} ${unitLabel}`;
}
