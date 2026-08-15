'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Loading, Error as ErrorState } from '@/components/ui/States';
import InvoiceFormModal from '@/components/patterns/InvoiceFormModal';
import { InvoiceStatusBadge } from '@/components/ui/InvoiceBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { Client, Project, Invoice } from '@/types';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [invData, clientData, projectData] = await Promise.all([
        apiFetch<Invoice>(`/api/invoices/${id}`),
        apiFetch<Client[]>('/api/clients'),
        apiFetch<Project[]>('/api/projects')
      ]);
      setInvoice(invData);
      setClients(clientData);
      setProjects(projectData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load invoice. Please try again.');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function markPaid() {
    if (!invoice || busy) return;
    setBusy(true);
    try {
      const updated = await apiFetch<Invoice>(`/api/invoices/${invoice.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'PAID' })
      });
      setInvoice(updated);
      showToast('Invoice marked as paid');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update invoice', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!invoice || busy) return;
    setBusy(true);
    try {
      await apiFetch(`/api/invoices/${invoice.id}`, { method: 'DELETE' });
      showToast('Invoice deleted');
      router.push('/invoices');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete invoice', 'error');
      setDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!invoice) return <Loading label="Loading invoice…" />;

  const canMarkPaid = !['PAID', 'CANCELLED'].includes(invoice.status);
  const balance = invoice.status === 'PAID' ? 0 : invoice.amount;

  return (
    <>
      <Link href="/invoices" className="sec-action" style={{ marginBottom: 18, display: 'inline-block' }}>
        ← Back to invoices
      </Link>

      <div className="pg-hd-row" style={{ marginBottom: 28 }}>
        <div>
          <div className="pg-eyebrow">Invoice</div>
          <h1 className="pg-title" style={{ marginBottom: 4 }}>
            #{invoice.invoiceNumber}.
          </h1>
          <p className="pg-sub" style={{ marginBottom: 6 }}>
            Issued {formatDate(invoice.issueDate)} · Due {formatDate(invoice.dueDate)}
          </p>
          <InvoiceStatusBadge status={invoice.status} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canMarkPaid && (
            <button className="btn btn-primary" onClick={markPaid} disabled={busy}>
              <svg viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Mark as Paid
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => setEditOpen(true)}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
            Delete
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 760 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
          <div>
            <div className="pg-eyebrow" style={{ marginBottom: 4 }}>
              Invoice
            </div>
            <div className="pg-title" style={{ fontSize: '1.8rem' }}>
              #{invoice.invoiceNumber}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="stat-label" style={{ marginBottom: 4 }}>
              Amount Due
            </div>
            <div className="inv-sum-v">{formatCurrency(balance)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 48, marginBottom: 32, flexWrap: 'wrap' }}>
          <div>
            <div className="stat-label" style={{ marginBottom: 4 }}>
              Billed To
            </div>
            <div className="tbl-name">{invoice.client?.name ?? 'Unknown client'}</div>
            {invoice.client?.company && <div className="tbl-sub">{invoice.client.company}</div>}
            <div className="tbl-sub">{invoice.client?.email ?? ''}</div>
          </div>
          <div>
            <div className="stat-label" style={{ marginBottom: 4 }}>
              Project
            </div>
            {invoice.project ? (
              <>
                <div className="tbl-name" style={{ fontWeight: 500 }}>
                  {invoice.project.name}
                </div>
                <div className="tbl-sub">{invoice.project.progress ?? 0}% complete</div>
              </>
            ) : (
              <div className="tbl-sub">—</div>
            )}
          </div>
        </div>

        <table className="tbl">
          <thead>
            <tr>
              <th>Description</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                {invoice.description || 'Professional services'}
                <div className="tbl-sub">Project milestone</div>
              </td>
              <td className="tbl-mono" style={{ textAlign: 'right' }}>
                {formatCurrency(invoice.amount)}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', paddingTop: 20 }}>
          <div className="kv-row" style={{ width: 260, borderBottom: 'none', fontSize: '0.9rem' }}>
            <span className="kv-k">Subtotal</span>
            <span className="kv-v">{formatCurrency(invoice.amount)}</span>
          </div>
          {invoice.status === 'PAID' && (
            <div className="kv-row" style={{ width: 260, borderBottom: 'none', color: 'var(--green-dark)' }}>
              <span className="kv-k">Paid</span>
              <span className="kv-v">− {formatCurrency(invoice.amount)}</span>
            </div>
          )}
          <div className="kv-row" style={{ width: 260 }}>
            <span className="kv-k" style={{ fontSize: '1rem', color: 'var(--brown)' }}>
              Total
            </span>
            <span className="kv-v" style={{ fontSize: '1.1rem' }}>
              {formatCurrency(balance)}
            </span>
          </div>
        </div>
      </div>

      <InvoiceFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setEditOpen(false);
          setInvoice(updated);
          showToast('Invoice updated');
        }}
        invoice={invoice}
        clients={clients}
        projects={projects}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this invoice?"
        message={`Invoice #${invoice.invoiceNumber} for ${formatCurrency(invoice.amount)} will be permanently deleted.`}
        confirmLabel="Delete Invoice"
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
}
