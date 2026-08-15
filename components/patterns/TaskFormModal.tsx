'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Modal from '@/components/ui/Modal';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { toISODate } from '@/lib/utils';
import type { Task } from '@/types';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (task: Task) => void;
  projectId: string;
  task?: Task | null;
}

export default function TaskFormModal({ open, onClose, onSaved, projectId, task }: TaskFormModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    dueDate: ''
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setForm(
        task
          ? {
              title: task.title,
              description: task.description,
              status: task.status,
              priority: task.priority,
              dueDate: toISODate(task.dueDate)
            }
          : { title: '', description: '', status: 'TODO', priority: 'MEDIUM', dueDate: '' }
      );
    }
  }, [open, task]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!form.title.trim()) {
      setError('Task title is required');
      return;
    }

    setLoading(true);
    try {
      const payload = { ...form, projectId, dueDate: form.dueDate || null };
      const saved = await apiFetch<Task>(task ? `/api/tasks/${task.id}` : '/api/tasks', {
        method: task ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(task ? 'Task updated' : 'Task created');
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-eyebrow">{task ? 'Edit Task' : 'New Task'}</div>
      <div className="modal-title">{task ? 'Update task.' : 'Add a task.'}</div>
      <div className="modal-sub">Break the project into actionable steps.</div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>TASK TITLE *</label>
          <input placeholder="e.g. Build checkout page" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>DESCRIPTION</label>
          <textarea placeholder="Details, acceptance criteria…" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>
        <div className="form-row" style={{ marginBottom: 0 }}>
          <div className="form-group">
            <label>STATUS</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
          <div className="form-group">
            <label>PRIORITY</label>
            <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 0, marginTop: 14 }}>
          <label>DUE DATE</label>
          <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
        </div>

        {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : task ? 'Save Changes' : 'Add Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
