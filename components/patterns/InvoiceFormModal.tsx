'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Modal from '@/components/ui/Modal';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { toISODate } from '@/lib/utils';
import type { Invoice, Client, Project } from '@/types';

interface InvoiceFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
  invoice?: Invoice | null;
  clients: Client[];
  projects: Project[];
  initialClientId?: string;
  initialProjectId?: string;
}

export default function InvoiceFormModal({
  open,
  onClose,
  onSaved,
  invoice,
  clients,
  projects,
  initialClientId,
  initialProjectId
}: InvoiceFormModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    clientId: '',
    projectId: '',
    description: '',
    amount: 0,
    status: 'DRAFT',
    issueDate: '',
    dueDate: ''
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setForm(
        invoice
          ? {
              clientId: invoice.clientId,
              projectId: invoice.projectId,
              description: invoice.description,
              amount: invoice.amount,
              status: invoice.status,
              issueDate: toISODate(invoice.issueDate),
              dueDate: toISODate(invoice.dueDate)
            }
          : {
              clientId: initialClientId ?? '',
              projectId: initialProjectId ?? '',
              description: '',
              amount: 0,
              status: 'DRAFT',
              issueDate: '',
              dueDate: ''
            }
      );
    }
  }, [open, invoice, initialClientId, initialProjectId]);

  const clientProjects = useMemo(
    () => projects.filter((p) => p.clientId === form.clientId),
    [projects, form.clientId]
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!form.clientId) {
      setError('Please select a client');
      return;
    }
    if (!form.projectId) {
      setError('Please select a project');
      return;
    }
    if (Number(form.amount) <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        issueDate: form.issueDate || null,
        dueDate: form.dueDate || null
      };
      const saved = await apiFetch<Invoice>(invoice ? `/api/invoices/${invoice.id}` : '/api/invoices', {
        method: invoice ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(invoice ? 'Invoice updated' : 'Invoice created');
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-eyebrow">{invoice ? 'Edit Invoice' : 'New Invoice'}</div>
      <div className="modal-title">{invoice ? 'Update invoice.' : 'Generate an invoice.'}</div>
      <div className="modal-sub">Create a billable invoice for a project milestone.</div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>CLIENT *</label>
          <select
            value={form.clientId}
            onChange={(e) => setForm((p) => ({ ...p, clientId: e.target.value, projectId: '' }))}
          >
            <option value="">Select a client…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>PROJECT *</label>
          <select value={form.projectId} onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))} disabled={!form.clientId}>
            <option value="">{form.clientId ? 'Select a project…' : 'Pick a client first'}</option>
            {clientProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {clientProjects.length === 0 && form.clientId && (
            <div className="form-error">This client has no projects yet — create one first.</div>
          )}
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>DESCRIPTION</label>
          <input placeholder="e.g. Development Phase — 50% completion" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>
        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label>AMOUNT (₹) *</label>
            <input type="number" min="0" step="1" placeholder="18000" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: Number(e.target.value) }))} />
          </div>
          <div className="form-group">
            <label>DUE DATE</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
          </div>
        </div>
        <div className="form-row" style={{ marginBottom: 0 }}>
          <div className="form-group">
            <label>ISSUE DATE</label>
            <input type="date" value={form.issueDate} onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>STATUS</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              <option value="DRAFT">Draft</option>
              <option value="SENT">Sent</option>
              <option value="PAID">Paid</option>
              <option value="OVERDUE">Overdue</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : invoice ? 'Save Changes' : 'Generate Invoice'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
