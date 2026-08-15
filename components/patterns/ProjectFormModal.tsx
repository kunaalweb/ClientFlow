'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Modal from '@/components/ui/Modal';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { toISODate } from '@/lib/utils';
import type { Project, Client } from '@/types';

type ClientOption = Pick<Client, 'id' | 'name'> & { company?: string };

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (project: Project) => void;
  project?: Project | null;
  clients: ClientOption[];
  initialClientId?: string;
}

export default function ProjectFormModal({ open, onClose, onSaved, project, clients, initialClientId }: ProjectFormModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    clientId: '',
    description: '',
    status: 'ACTIVE',
    progress: 0,
    startDate: '',
    dueDate: '',
    budget: 0
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setForm(
        project
          ? {
              name: project.name,
              clientId: project.clientId,
              description: project.description,
              status: project.status,
              progress: project.progress,
              startDate: toISODate(project.startDate),
              dueDate: toISODate(project.dueDate),
              budget: project.budget
            }
          : { name: '', clientId: initialClientId ?? '', description: '', status: 'ACTIVE', progress: 0, startDate: '', dueDate: '', budget: 0 }
      );
    }
  }, [open, project, initialClientId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!form.name.trim()) {
      setError('Project name is required');
      return;
    }
    if (!form.clientId) {
      setError('Please assign a client');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        budget: Number(form.budget) || 0,
        progress: Number(form.progress) || 0,
        startDate: form.startDate || null,
        dueDate: form.dueDate || null
      };
      const saved = await apiFetch<Project>(project ? `/api/projects/${project.id}` : '/api/projects', {
        method: project ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(project ? 'Project updated' : 'Project created');
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-eyebrow">{project ? 'Edit Project' : 'New Project'}</div>
      <div className="modal-title">{project ? 'Update project.' : 'Start a project.'}</div>
      <div className="modal-sub">Assign a client, set a budget, and track progress together.</div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>PROJECT NAME *</label>
          <input placeholder="e.g. E-commerce Redesign" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>ASSIGN CLIENT *</label>
          <select value={form.clientId} onChange={(e) => setForm((p) => ({ ...p, clientId: e.target.value }))}>
            <option value="">Select a client…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.company ? ` · ${c.company}` : ''}
              </option>
            ))}
          </select>
          {clients.length === 0 && <div className="form-error">No clients yet — add a client first.</div>}
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>DESCRIPTION</label>
          <textarea placeholder="Scope, goals, and deliverables…" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>
        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label>START DATE</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>DUE DATE</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
          </div>
        </div>
        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label>BUDGET (₹)</label>
            <input type="number" min="0" placeholder="60000" value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: Number(e.target.value) }))} />
          </div>
          <div className="form-group">
            <label>STATUS</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              <option value="ACTIVE">Active</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="COMPLETED">Completed</option>
              <option value="ON_HOLD">On Hold</option>
            </select>
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>PROGRESS (0–100%)</label>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={form.progress}
            onChange={(e) => setForm((p) => ({ ...p, progress: Number(e.target.value) }))}
            style={{ padding: 0, accentColor: 'var(--terracotta)' }}
          />
          <span className="form-error" style={{ color: 'var(--brown-mid)' }}>{form.progress}%</span>
        </div>

        {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : project ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
