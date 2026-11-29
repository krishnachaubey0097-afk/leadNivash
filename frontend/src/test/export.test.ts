import { describe, expect, it } from 'vitest';
import {
  BUYER_EXPORT_COLUMNS,
  PROPERTY_EXPORT_COLUMNS,
  buildExportMatrix,
  formatPdfText,
  sanitizeSpreadsheetText,
} from '../lib/export/dataExport';
import type { BuyerItem } from '../lib/api/buyers';
import type { PropertyItem } from '../lib/api/properties';

describe('Buyers & Properties Excel / PDF Export Mapping', () => {
  it('neutralizes formula injection characters in spreadsheet cells', () => {
    expect(sanitizeSpreadsheetText('=CMD("calc")')).toBe(`'=CMD("calc")`);
    expect(sanitizeSpreadsheetText('+123')).toBe(`'+123`);
    expect(sanitizeSpreadsheetText('Sector 12')).toBe('Sector 12');
    expect(sanitizeSpreadsheetText('')).toBe('-');
  });

  it('converts Rupee symbols cleanly for standard PDF Helvetica rendering', () => {
    expect(formatPdfText('₹1.35 Cr • Immediate')).toBe('Rs. 1.35 Cr - Immediate');
  });

  it('builds structured tabular rows for Buyers without leaking undefined cells', () => {
    const sampleBuyers: BuyerItem[] = [
      {
        _id: 'b1',
        name: 'Rajesh Sharma',
        phone: '+919876500001',
        localities: [{ display: 'Model Town', key: 'model-town' }],
        types: ['Floor', 'Flat'],
        purpose: 'Sale',
        budget: { minPaise: 1000000000, maxPaise: 1350000000, isApproximate: true },
        sizeGaj: { min: 200, max: 250 },
        urgency: 'hot',
        status: 'active',
        notes: 'Urgent cheque-ready',
        createdAt: '2026-11-28T10:00:00.000Z',
      },
    ];

    const matrix = buildExportMatrix({
      title: 'Buyers',
      sheetName: 'Buyers',
      fileNamePrefix: 'buyers',
      columns: BUYER_EXPORT_COLUMNS,
      rows: sampleBuyers,
    });

    expect(matrix.headers).toContain('Client Name');
    expect(matrix.headers).toContain('Budget Range');
    expect(matrix.rows).toHaveLength(1);
    expect(matrix.rows[0]?.[1]).toBe('Rajesh Sharma');
    expect(matrix.rows[0]?.[6]).toBe('Model Town');
    expect(matrix.rows[0]?.[8]).toBe('200 - 250 Gaj');
    expect(matrix.rows[0]?.[9]).toBe('Immediate');
  });

  it('builds structured tabular rows for Properties with Owner Vault omitted', () => {
    const sampleProps: PropertyItem[] = [
      {
        _id: 'p1',
        title: '3 BHK Luxury Builder Floor',
        type: 'Floor',
        category: 'Residential',
        purpose: 'Sale',
        locality: 'Sector 12',
        city: 'Panipat',
        size: { value: 250, unit: 'gaj' },
        priceDemandPaise: 1450000000,
        facing: 'North-East',
        status: 'available',
        tags: ['Corner', 'Lift'],
        createdAt: '2026-11-28T10:00:00.000Z',
      },
    ];

    const matrix = buildExportMatrix({
      title: 'Properties',
      sheetName: 'Properties',
      fileNamePrefix: 'properties',
      columns: PROPERTY_EXPORT_COLUMNS,
      rows: sampleProps,
    });

    expect(matrix.headers).not.toContain('Owner');
    expect(matrix.rows).toHaveLength(1);
    expect(matrix.rows[0]?.[1]).toBe('3 BHK Luxury Builder Floor');
    expect(matrix.rows[0]?.[7]).toBe('250 Gaj');
    expect(matrix.rows[0]?.[9]).toBe('North-East');
    expect(matrix.rows[0]?.[11]).toBe('Corner, Lift');
  });
});
