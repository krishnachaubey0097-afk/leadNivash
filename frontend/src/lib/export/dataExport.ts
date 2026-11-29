import type { BuyerItem } from '../api/buyers';
import type { PropertyItem } from '../api/properties';
import type { UnifiedInquiryRow } from '../../domain/buyers/buyerDomain';
import { formatBuyerLocalities, formatBuyerUrgencyLabel } from '../../domain/buyers/buyerDomain';
import { formatPropertySizeLabel } from '../../domain/properties/propertyDomain';
import { formatDisplayDate } from '../format';
import { formatRupees } from '../money';
import { BRAND_NAME } from '../../config/constants';

export type ExportFormat = 'excel' | 'pdf';

export interface TabularExportColumn<T> {
  header: string;
  width: number;
  getValue: (row: T, index: number) => string;
}

export interface TabularExportSpec<T> {
  title: string;
  subtitle?: string;
  sheetName: string;
  fileNamePrefix: string;
  columns: Array<TabularExportColumn<T>>;
  rows: T[];
}

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel leading `=`, `+`, `-`, `@`, tab, CR).
 */
export function sanitizeSpreadsheetText(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '-';
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Standard Type1 Helvetica inside jsPDF does not include U+20B9 (`₹`).
 * Converts rupee symbols cleanly to `Rs. ` for crisp PDF rendering.
 */
export function formatPdfText(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/₹\s*/g, 'Rs. ')
    .replace(/•/g, '-')
    .replace(/—|–/g, '-') || '-';
}

function formatBuyerBudgetRange(buyer: BuyerItem): string {
  const min = buyer.budget?.minPaise;
  const max = buyer.budget?.maxPaise;
  const prefix = buyer.budget?.isApproximate ? '~' : '';
  if (min && max && min !== max) {
    return `${prefix}${formatRupees(min)} - ${formatRupees(max)}`;
  }
  if (max) {
    return `${prefix}Up to ${formatRupees(max)}`;
  }
  if (min) {
    return `${prefix}From ${formatRupees(min)}`;
  }
  return '-';
}

function formatBuyerSizeRange(buyer: BuyerItem): string {
  const min = buyer.sizeGaj?.min;
  const max = buyer.sizeGaj?.max;
  if (min && max) return `${min} - ${max} Gaj`;
  if (max) return `Up to ${max} Gaj`;
  if (min) return `${min}+ Gaj`;
  return '-';
}

function capitalizeWord(value?: string): string {
  if (!value) return '-';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export const BUYER_EXPORT_COLUMNS: Array<TabularExportColumn<BuyerItem>> = [
  { header: '#', width: 6, getValue: (_b, idx) => String(idx + 1) },
  { header: 'Client Name', width: 22, getValue: (b) => b.name || '-' },
  { header: 'Phone', width: 16, getValue: (b) => b.phone || b.phoneE164 || '-' },
  { header: 'Email', width: 24, getValue: (b) => b.email || '-' },
  { header: 'Purpose', width: 10, getValue: (b) => b.purpose || 'Sale' },
  {
    header: 'Property Types',
    width: 18,
    getValue: (b) => (b.types && b.types.length > 0 ? b.types.join(', ') : '-'),
  },
  { header: 'Preferred Localities', width: 26, getValue: (b) => formatBuyerLocalities(b) },
  { header: 'Budget Range', width: 22, getValue: (b) => formatBuyerBudgetRange(b) },
  { header: 'Plot / Area Size', width: 16, getValue: (b) => formatBuyerSizeRange(b) },
  { header: 'Urgency', width: 14, getValue: (b) => formatBuyerUrgencyLabel(b.urgency) },
  { header: 'Status', width: 12, getValue: (b) => capitalizeWord(b.status) },
  { header: 'Notes', width: 32, getValue: (b) => b.notes || '-' },
  {
    header: 'Added On',
    width: 15,
    getValue: (b) => formatDisplayDate(b.createdAt || b.updatedAt),
  },
];

export const INQUIRY_EXPORT_COLUMNS: Array<TabularExportColumn<UnifiedInquiryRow>> = [
  { header: '#', width: 6, getValue: (_r, idx) => String(idx + 1) },
  { header: 'Client Name', width: 22, getValue: (r) => r.clientName || '-' },
  { header: 'Phone', width: 16, getValue: (r) => r.clientPhone || '-' },
  {
    header: 'Source',
    width: 14,
    getValue: (r) =>
      r.source === 'flyer' ? 'Flyer' : r.source === 'lead_form' ? 'Share Form' : 'Quick Chat',
  },
  { header: 'Requirement', width: 28, getValue: (r) => r.requirement || '-' },
  { header: 'Budget', width: 20, getValue: (r) => r.budgetLabel || '-' },
  { header: 'Locality', width: 24, getValue: (r) => r.locality || '-' },
  { header: 'Status', width: 14, getValue: (r) => capitalizeWord(r.status) },
  { header: 'Received On', width: 15, getValue: (r) => formatDisplayDate(r.receivedAt) },
];

export const PROPERTY_EXPORT_COLUMNS: Array<TabularExportColumn<PropertyItem>> = [
  { header: '#', width: 6, getValue: (_p, idx) => String(idx + 1) },
  { header: 'Title', width: 28, getValue: (p) => p.title || '-' },
  { header: 'Type', width: 12, getValue: (p) => p.type || '-' },
  { header: 'Category', width: 14, getValue: (p) => p.category || 'Residential' },
  { header: 'Purpose', width: 10, getValue: (p) => p.purpose || 'Sale' },
  { header: 'Locality', width: 24, getValue: (p) => p.locality || '-' },
  { header: 'City', width: 14, getValue: (p) => p.city || 'Panipat' },
  { header: 'Size', width: 15, getValue: (p) => formatPropertySizeLabel(p) },
  {
    header: 'Demand Price',
    width: 18,
    getValue: (p) => `${p.isApproxPrice ? '~' : ''}${formatRupees(p.priceDemandPaise || 0)}`,
  },
  { header: 'Facing', width: 14, getValue: (p) => p.facing || '-' },
  { header: 'Status', width: 12, getValue: (p) => capitalizeWord(p.status) },
  {
    header: 'Tags',
    width: 24,
    getValue: (p) => (p.tags && p.tags.length > 0 ? p.tags.join(', ') : '-'),
  },
  {
    header: 'Added On',
    width: 15,
    getValue: (p) => formatDisplayDate(p.createdAt || p.updatedAt),
  },
];

export function buildExportMatrix<T>(spec: TabularExportSpec<T>): {
  headers: string[];
  rows: string[][];
} {
  const headers = spec.columns.map((c) => c.header);
  const rows = spec.rows.map((item, idx) =>
    spec.columns.map((col) => sanitizeSpreadsheetText(col.getValue(item, idx)))
  );
  return { headers, rows };
}

function buildFileName(prefix: string, ext: 'xlsx' | 'pdf'): string {
  const stamp = new Date().toISOString().split('T')[0];
  return `${prefix}-${stamp}.${ext}`;
}

export async function exportTabularExcel<T>(spec: TabularExportSpec<T>): Promise<string> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const { headers, rows } = buildExportMatrix(spec);

  const headerRow = headers.map((header) => ({
    value: header,
    fontWeight: 'bold' as const,
    backgroundColor: '#EFF5EC',
    color: '#12140F',
    borderColor: '#D6DFD1',
  }));

  const dataRows = rows.map((row) =>
    row.map((cell) => ({
      type: String,
      value: cell,
      color: '#12140F',
      wrap: true,
    }))
  );

  const fileName = buildFileName(spec.fileNamePrefix, 'xlsx');
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: spec.sheetName.slice(0, 31),
    columns: spec.columns.map((col) => ({ width: col.width })),
  }).toFile(fileName);

  return fileName;
}

export async function exportTabularPdf<T>(spec: TabularExportSpec<T>): Promise<string> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generatedLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Top brand header strip
  doc.setFillColor(18, 20, 15);
  doc.rect(0, 0, pageWidth, 58, 'F');
  doc.setFillColor(159, 232, 112);
  doc.rect(0, 58, pageWidth, 3, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`${BRAND_NAME} - ${formatPdfText(spec.title)}`, 32, 27);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(220, 230, 222);
  const subtitle = formatPdfText(
    spec.subtitle || `${spec.rows.length} records exported on ${generatedLabel}`
  );
  doc.text(subtitle, 32, 44);

  const head = [spec.columns.map((c) => formatPdfText(c.header))];
  const body = spec.rows.map((item, idx) =>
    spec.columns.map((col) => formatPdfText(col.getValue(item, idx)))
  );

  autoTable(doc, {
    startY: 74,
    head,
    body,
    margin: { left: 24, right: 24, bottom: 34 },
    styles: {
      fontSize: 8,
      cellPadding: 5,
      textColor: [18, 20, 15],
      lineColor: [226, 232, 240],
      lineWidth: 0.4,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [239, 245, 236],
      textColor: [18, 20, 15],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didDrawPage: (data) => {
      const totalPages = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`${BRAND_NAME} Broker Export • Generated ${generatedLabel}`.replace(/•/g, '-'), 24, pageHeight - 14);
      doc.text(
        `Page ${data.pageNumber} of ${totalPages}`,
        pageWidth - 24,
        pageHeight - 14,
        { align: 'right' }
      );
    },
  });

  const fileName = buildFileName(spec.fileNamePrefix, 'pdf');
  doc.save(fileName);
  return fileName;
}

export async function exportBuyersData(
  format: ExportFormat,
  buyers: BuyerItem[],
  subtitle?: string
): Promise<string> {
  const spec: TabularExportSpec<BuyerItem> = {
    title: 'Buyers & Requirements Report',
    subtitle:
      subtitle ||
      `${buyers.length} buyer requirement${buyers.length === 1 ? '' : 's'} exported`,
    sheetName: 'Buyers',
    fileNamePrefix: 'leadnivash-buyers',
    columns: BUYER_EXPORT_COLUMNS,
    rows: buyers,
  };
  return format === 'excel' ? exportTabularExcel(spec) : exportTabularPdf(spec);
}

export async function exportInquiriesData(
  format: ExportFormat,
  inquiries: UnifiedInquiryRow[],
  subtitle?: string
): Promise<string> {
  const spec: TabularExportSpec<UnifiedInquiryRow> = {
    title: 'Buyer Inquiries Report',
    subtitle:
      subtitle ||
      `${inquiries.length} incoming inquir${inquiries.length === 1 ? 'y' : 'ies'} exported`,
    sheetName: 'Inquiries',
    fileNamePrefix: 'leadnivash-inquiries',
    columns: INQUIRY_EXPORT_COLUMNS,
    rows: inquiries,
  };
  return format === 'excel' ? exportTabularExcel(spec) : exportTabularPdf(spec);
}

export async function exportPropertiesData(
  format: ExportFormat,
  properties: PropertyItem[],
  subtitle?: string
): Promise<string> {
  const spec: TabularExportSpec<PropertyItem> = {
    title: 'Properties Inventory Report',
    subtitle:
      subtitle ||
      `${properties.length} property listing${properties.length === 1 ? '' : 's'} exported`,
    sheetName: 'Properties',
    fileNamePrefix: 'leadnivash-properties',
    columns: PROPERTY_EXPORT_COLUMNS,
    rows: properties,
  };
  return format === 'excel' ? exportTabularExcel(spec) : exportTabularPdf(spec);
}
