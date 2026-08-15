'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Modal from '@/components/ui/Modal';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import type { Client } from '@/types';

interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (client: Client) => void;
  client?: Client | null;
}

const EMPTY = { name: '', email: '', phone: '', company: '', status: 'ACTIVE', notes: '' };

export default function ClientFormModal({ open, onClose, onSaved, client }: ClientFormModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setForm(client ? { name: client.name, email: client.email, phone: client.phone, company: client.company, status: client.status, notes: client.notes } : EMPTY);
    }
  }, [open, client]);

  function set<K extends keyof typeof EMPTY>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }

    setLoading(true);
    try {
      const saved = await apiFetch<Client>(client ? `/api/clients/${client.id}` : '/api/clients', {
        method: client ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      showToast(client ? 'Client updated' : 'Client created');
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save client. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-eyebrow">{client ? 'Edit Client' : 'New Client'}</div>
      <div className="modal-title">{client ? 'Update client.' : 'Add a client.'}</div>
      <div className="modal-sub">Their details stay synced across projects, invoices, and documents.</div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>NAME *</label>
          <input placeholder="e.g. Priya Nair" value={form.name} onChange={(e) => set('name', e.target.value)} required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>EMAIL</label>
          <input type="email" placeholder="priya@brand.co" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </div>
        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label>PHONE</label>
            <input type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
          <div className="form-group">
            <label>COMPANY</label>
            <input placeholder="D2C Skincare Brand" value={form.company} onChange={(e) => set('company', e.target.value)} />
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>STATUS</label>
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            <option value="ACTIVE">Active</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>NOTES (optional)</label>
          <textarea placeholder="Any initial context about this client…" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>

        {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : client ? 'Save Changes' : 'Add Client'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
