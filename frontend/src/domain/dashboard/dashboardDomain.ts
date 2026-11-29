import type { BuyerItem } from '../../lib/api/buyers';
import type { PropertyItem } from '../../lib/api/properties';
import { formatRupees } from '../../lib/money';

export interface DashboardMatchCard {
  id: string;
  score: number;
  propertyTitle: string;
  locality: string;
  propertyPrice: number;
  buyerName: string;
  buyerBudget: string;
  badge: 'perfect' | 'good';
}

export function computePropertyBuyerMatches(
  properties: PropertyItem[],
  buyers: BuyerItem[]
): DashboardMatchCard[] {
  if (properties.length === 0 || buyers.length === 0) return [];
  const results: DashboardMatchCard[] = [];

  const availableProps = properties.filter((p) => p.status === 'available');
  const activeBuyers = buyers.filter((b) => b.status === 'active');

  for (const p of availableProps) {
    for (const b of activeBuyers) {
      let score = 50;
      const pLoc = (p.locality || '').toLowerCase();
      const hasLocMatch = b.localities?.some((loc) => {
        const l = typeof loc === 'string' ? loc.toLowerCase() : loc.display.toLowerCase();
        return pLoc.includes(l) || l.includes(pLoc);
      });
      if (hasLocMatch) score += 25;

      const hasTypeMatch = b.types?.some(
        (t) => t.toLowerCase() === (p.type || '').toLowerCase()
      );
      if (hasTypeMatch) score += 15;

      if (b.budget?.maxPaise && p.priceDemandPaise) {
        if (p.priceDemandPaise <= b.budget.maxPaise * 1.1) score += 10;
        else score -= 15;
      }

      if (score >= 70) {
        results.push({
          id: `${p._id}_${b._id}`,
          score: Math.min(99, score),
          propertyTitle: p.title || `${p.size?.value || ''} ${p.size?.unit || ''} ${p.type}`,
          locality: p.locality,
          propertyPrice: p.priceDemandPaise,
          buyerName: b.name,
          buyerBudget: formatRupees(b.budget?.maxPaise),
          badge: score >= 85 ? 'perfect' : 'good',
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 6);
}
