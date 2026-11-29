import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { ExportFormat } from '../../lib/export/dataExport';

export interface ExportDropdownButtonProps {
  label?: string;
  disabled?: boolean;
  onExport: (format: ExportFormat) => Promise<void> | void;
  className?: string;
}

/**
 * Reusable Export action menu offering Excel (.xlsx) and PDF (.pdf) downloads
 * styled consistently with LeadNivash's crisp white & ink dropdown system.
 */
export function ExportDropdownButton({
  label = 'Export',
  disabled = false,
  onExport,
  className,
}: ExportDropdownButtonProps) {
  const [isExporting, setIsExporting] = useState<ExportFormat | null>(null);

  const handleSelect = async (format: ExportFormat) => {
    if (disabled || isExporting) return;
    setIsExporting(format);
    try {
      await onExport(format);
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={disabled || Boolean(isExporting)}
          aria-label={`${label} as Excel or PDF`}
          className={clsx(
            'inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] sm:min-h-0 h-12 sm:h-11 rounded-input border border-ink-black/15 bg-white text-[#12140F] text-xs sm:text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(18,20,15,0.05)] transition-all cursor-pointer whitespace-nowrap',
            'hover:bg-lime-soft/50 hover:border-ink-black/30',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            className
          )}
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin text-brand-700 shrink-0" />
          ) : (
            <Download className="w-4 h-4 text-brand-700 shrink-0" />
          )}
          <span>{isExporting === 'excel' ? 'Excel…' : isExporting === 'pdf' ? 'PDF…' : label}</span>
          <ChevronDown className="w-3.5 h-3.5 text-[#12140F]/60 shrink-0" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[205px] rounded-[14px] border border-brand-600/20 bg-white p-1.5 shadow-xl text-[#12140F] animate-in fade-in zoom-in-95 duration-150"
        >
          <DropdownMenu.Item
            onSelect={() => handleSelect('excel')}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#12140F] cursor-pointer outline-none transition-colors hover:bg-brand-50/70 focus:bg-brand-50/70 data-[highlighted]:bg-brand-50/70"
          >
            <FileSpreadsheet className="w-4 h-4 text-brand-700 shrink-0" />
            <div className="flex flex-col text-left">
              <span>Download Excel (.xlsx)</span>
              <span className="text-[10px] font-medium text-[#12140F]/60">
                Full spreadsheet columns
              </span>
            </div>
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={() => handleSelect('pdf')}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#12140F] cursor-pointer outline-none transition-colors hover:bg-brand-50/70 focus:bg-brand-50/70 data-[highlighted]:bg-brand-50/70"
          >
            <FileText className="w-4 h-4 text-[#12140F]/80 shrink-0" />
            <div className="flex flex-col text-left">
              <span>Download PDF (.pdf)</span>
              <span className="text-[10px] font-medium text-[#12140F]/60">
                Print-ready client report
              </span>
            </div>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
