'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import InvoiceFormModal from '@/components/patterns/InvoiceFormModal';
import { InvoiceStatusBadge } from '@/components/ui/InvoiceBadge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Client, Project, Invoice, InvoiceStatus } from '@/types';

interface InvoiceSummary {
  totalInvoiced: number;
  totalCollected: number;
  awaiting: number;
  overdue: number;
  counts: { total: number; paid: number; pending: number; overdue: number; draft: number };
}

interface InvoicesResponse {
  invoices: Invoice[];
  summary: InvoiceSummary;
}

type TabFilter = 'ALL' | 'PENDING' | 'PAID' | 'OVERDUE' | 'DRAFT' | 'CANCELLED';

const TABS: Array<{ value: TabFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'CANCELLED', label: 'Cancelled' }
];

function matchesTab(inv: Invoice, tab: TabFilter): boolean {
  switch (tab) {
    case 'ALL':
      return true;
    case 'PENDING':
      return inv.status === 'SENT' || inv.status === 'OVERDUE';
    case 'OVERDUE':
      return inv.status === 'OVERDUE';
    case 'PAID':
      return inv.status === 'PAID';
    case 'DRAFT':
      return inv.status === 'DRAFT';
    case 'CANCELLED':
      return inv.status === 'CANCELLED';
    default:
      return true;
  }
}

function InvoicesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [data, setData] = useState<InvoicesResponse | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabFilter>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [initialClientId, setInitialClientId] = useState<string | undefined>(undefined);
  const [initialProjectId, setInitialProjectId] = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [invData, clientData, projectData] = await Promise.all([
        apiFetch<InvoicesResponse>('/api/invoices'),
        apiFetch<Client[]>('/api/clients'),
        apiFetch<Project[]>('/api/projects')
      ]);
      setData(invData);
      setClients(clientData);
      setProjects(projectData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load invoices. Please try again.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (params.get('new') === '1') {
      setInitialClientId(params.get('client') ?? undefined);
      setInitialProjectId(params.get('project') ?? undefined);
      setModalOpen(true);
      router.replace('/invoices');
    }
  }, [params, router]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading invoices…" />;

  const { invoices, summary } = data;
  const filtered = invoices.filter((inv) => matchesTab(inv, tab));

  return (
    <>
      <div className="pg-hd-row">
        <div>
          <div className="pg-eyebrow">Billing</div>
          <h1 className="pg-title">
            Money <em>flow.</em>
          </h1>
          <p className="pg-sub">Invoices you have sent, and what is still waiting.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <svg viewBox="0 0 24 24">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Invoice
        </button>
      </div>

      <div className="inv-summary">
        <div className="inv-sum-card">
          <div className="inv-sum-v">{formatCurrency(summary.totalInvoiced)}</div>
          <div className="inv-sum-l">Total Invoiced</div>
        </div>
        <div className="inv-sum-card">
          <div className="inv-sum-v" style={{ color: 'var(--green-dark)' }}>
            {formatCurrency(summary.totalCollected)}
          </div>
          <div className="inv-sum-l">Collected</div>
        </div>
        <div className="inv-sum-card">
          <div className="inv-sum-v" style={{ color: 'var(--terra-dark)' }}>
            {formatCurrency(summary.awaiting)}
          </div>
          <div className="inv-sum-l">Awaiting Payment</div>
        </div>
      </div>

      <div className="inv-filter-row">
        {TABS.map((t) => (
          <button
            key={t.value}
            className={cn('filter-tab', tab === t.value && 'active')}
            onClick={() => setTab(t.value)}
          >
            {t.label}
            {t.value === 'PENDING' && summary.counts.pending > 0 && (
              <span style={{ marginLeft: 6, opacity: 0.75 }}>({summary.counts.pending})</span>
            )}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <span className="tbl-sub" style={{ fontSize: '0.75rem' }}>
          {summary.overdue > 0 && <span style={{ color: 'var(--red)', fontWeight: 600 }}>{formatCurrency(summary.overdue)} overdue</span>}
        </span>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {filtered.length === 0 ? (
          <Empty
            title={invoices.length === 0 ? 'No invoices yet' : 'No invoices in this view'}
            subtitle={
              invoices.length === 0
                ? 'Create your first invoice once a project hits a billable milestone.'
                : 'Try a different filter.'
            }
            action={
              invoices.length === 0 ? (
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => setModalOpen(true)}>
                  New Invoice
                </button>
              ) : undefined
            }
          />
        ) : (
          <table className="tbl" style={{ minWidth: 720 }}>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Client</th>
                <th>Amount</th>
                <th>Due Date</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <Link href={`/invoices/${inv.id}`}>
                      <div className="tbl-name">#{inv.invoiceNumber}</div>
                      {inv.project?.name && <div className="tbl-sub">{inv.project.name}</div>}
                    </Link>
                  </td>
                  <td>
                    <div className="tbl-name" style={{ fontWeight: 500 }}>
                      {inv.client?.name ?? '—'}
                    </div>
                  </td>
                  <td className="tbl-mono">{formatCurrency(inv.amount)}</td>
                  <td className="tbl-sub">{formatDate(inv.dueDate)}</td>
                  <td>
                    <InvoiceStatusBadge status={inv.status} />
                  </td>
                  <td>
                    <Link href={`/invoices/${inv.id}`} className="sec-action">
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <InvoiceFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          load();
        }}
        clients={clients}
        projects={projects}
        initialClientId={initialClientId}
        initialProjectId={initialProjectId}
      />
    </>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense>
      <InvoicesInner />
    </Suspense>
  );
}
