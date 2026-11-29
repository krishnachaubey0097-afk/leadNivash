import { describe, it, expect } from 'vitest';
import {
  countMatchingPropertiesForBuyer,
  filterAndSortBuyers,
  maskPhoneDisplay,
} from '../domain/buyers/buyerDomain';
import {
  countMatchingBuyersForProperty,
  filterAndSortProperties,
} from '../domain/properties/propertyDomain';
import { computePropertyBuyerMatches } from '../domain/dashboard/dashboardDomain';
import type { BuyerItem } from '../lib/api/buyers';
import type { PropertyItem } from '../lib/api/properties';

const SAMPLE_BUYERS: BuyerItem[] = [
  {
    _id: 'b1',
    name: 'Aman Verma',
    phone: '+919811111111',
    localities: [{ display: 'Model Town', key: 'model-town' }],
    types: ['Plot'],
    purpose: 'Sale',
    budget: { maxPaise: 1200000000 }, // 1.2 Cr
    urgency: 'hot',
    status: 'active',
    createdAt: '2026-01-01T10:00:00Z',
  },
  {
    _id: 'b2',
    name: 'Neha Singh',
    phone: '+919822222222',
    localities: [{ display: 'Sector 18', key: 'sector-18' }],
    types: ['Floor'],
    purpose: 'Sale',
    budget: { maxPaise: 850000000 }, // 85 L
    urgency: 'cold',
    status: 'paused',
    createdAt: '2026-01-02T10:00:00Z',
  },
];

const SAMPLE_PROPERTIES: PropertyItem[] = [
  {
    _id: 'p1',
    title: '250 Gaj Model Town Plot',
    type: 'Plot',
    category: 'Residential',
    purpose: 'Sale',
    locality: 'Model Town',
    city: 'Panipat',
    size: { value: 250, unit: 'gaj' },
    priceDemandPaise: 1100000000, // 1.1 Cr
    status: 'available',
    tags: [],
    photos: [],
    createdAt: '2026-01-03T10:00:00Z',
  },
];

describe('Domain Business Logic (Buyers, Properties, Dashboard Matching)', () => {
  it('masks phone numbers consistently', () => {
    expect(maskPhoneDisplay('+919811111111')).toBe('+9198 •••••');
    expect(maskPhoneDisplay('')).toBe('—');
  });

  it('filters & sorts buyers by urgency, search, and budget', () => {
    const res = filterAndSortBuyers(SAMPLE_BUYERS, {
      filterUrgency: 'hot',
      searchQuery: 'aman',
      selectedType: 'all',
      minBudgetLakhs: '100',
      maxBudgetLakhs: '150',
      selectedLocality: 'Model',
      selectedStatus: 'active',
      sortBy: 'budget_desc',
    });
    expect(res).toHaveLength(1);
    expect(res[0]._id).toBe('b1');
  });

  it('filters & sorts properties accurately', () => {
    const res = filterAndSortProperties(SAMPLE_PROPERTIES, {
      filterStatus: 'available',
      searchQuery: 'Model Town',
      selectedType: 'plot',
      minPriceLakhs: '50',
      maxPriceLakhs: '150',
      minSize: '200',
      maxSize: '300',
      selectedLocality: 'Panipat',
      sortOption: 'price_asc',
    });
    expect(res).toHaveLength(1);
    expect(res[0]._id).toBe('p1');
  });

  it('counts matches & computes dashboard match cards accurately', () => {
    expect(countMatchingPropertiesForBuyer(SAMPLE_BUYERS[0], SAMPLE_PROPERTIES)).toBe(1);
    expect(countMatchingBuyersForProperty(SAMPLE_PROPERTIES[0], SAMPLE_BUYERS)).toBe(1);

    const cards = computePropertyBuyerMatches(SAMPLE_PROPERTIES, SAMPLE_BUYERS);
    expect(cards).toHaveLength(1);
    expect(cards[0].badge).toBe('perfect');
    expect(cards[0].score).toBe(99);
  });
});
