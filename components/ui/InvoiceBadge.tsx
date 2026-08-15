import { cn } from '@/lib/utils';
import type { InvoiceStatus } from '@/types';

const INVOICE_BADGE_CLASS: Record<InvoiceStatus, string> = {
  DRAFT: 'b-hold',
  SENT: 'b-due',
  PAID: 'b-paid',
  OVERDUE: 'b-overdue',
  CANCELLED: 'b-hold'
};

const INVOICE_BADGE_LABEL: Record<InvoiceStatus, string> = {
  DRAFT: 'Draft',
  SENT: 'Pending',
  PAID: 'Paid',
  OVERDUE: 'Overdue',
  CANCELLED: 'Cancelled'
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return <span className={cn('badge', INVOICE_BADGE_CLASS[status] ?? 'b-hold')}>{INVOICE_BADGE_LABEL[status] ?? status}</span>;
}

export const INVOICE_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SENT', label: 'Sent' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'CANCELLED', label: 'Cancelled' }
] as const;
