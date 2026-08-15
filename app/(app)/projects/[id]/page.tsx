'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import ProjectFormModal from '@/components/patterns/ProjectFormModal';
import TaskFormModal from '@/components/patterns/TaskFormModal';
import ActivityFeed from '@/components/patterns/ActivityFeed';
import { ProjectStatusPill } from '@/components/ui/StatusPills';
import { BigProgressBar } from '@/components/ui/ProgressBar';
import { InvoiceStatusBadge } from '@/components/ui/InvoiceBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import type { Project, Task, ActivityType, TaskStatus, TaskPriority } from '@/types';

interface ProjectDetail {
  project: Project;
  tasks: Array<{
    id: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    description: string;
    amount: number;
    status: string;
    dueDate: string | null;
  }>;
  documents: Array<{ id: string; name: string; fileUrl: string; fileSize: number; createdAt: string }>;
  activity: Array<{ id: string; type: ActivityType; message: string; createdAt: string }>;
  totals: { invoiceTotal: number; paidTotal: number };
}

const PRIO_CLASS: Record<TaskPriority, string> = {
  LOW: 'prio-low',
  MEDIUM: 'prio-med',
  HIGH: 'prio-high'
};

const PRIO_LABEL: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High'
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<ProjectDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clients, setClients] = useState<Array<{ id: string; name: string; company: string }>>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [detail, clientData] = await Promise.all([
        apiFetch<ProjectDetail>(`/api/projects/${id}`),
        apiFetch<Array<{ id: string; name: string; company: string }>>('/api/clients')
      ]);
      setData(detail);
      setClients(clientData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load project. Please try again.');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/projects/${id}`, { method: 'DELETE' });
      showToast('Project deleted');
      router.push('/projects');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete project', 'error');
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  async function toggleTask(task: ProjectDetail['tasks'][number], completed: boolean) {
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: completed ? 'COMPLETED' : 'TODO' })
      });
      showToast(completed ? 'Task completed' : 'Task reopened');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update task', 'error');
    }
  }

  async function deleteTask(task: ProjectDetail['tasks'][number]) {
    try {
      await apiFetch(`/api/tasks/${task.id}`, { method: 'DELETE' });
      showToast('Task deleted');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete task', 'error');
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading project…" />;

  const { project, tasks, invoices, documents, activity, totals } = data;
  const doneCount = tasks.filter((t) => t.status === 'COMPLETED').length;

  return (
    <>
      <Link href="/projects" className="sec-action" style={{ marginBottom: 18, display: 'inline-block' }}>
        ← Back to projects
      </Link>

      <div className="pg-hd-row" style={{ marginBottom: 28 }}>
        <div>
          <h1 className="pg-title" style={{ marginBottom: 4 }}>
            {project.name}.
          </h1>
          <p className="pg-sub" style={{ marginBottom: 6 }}>
            {project.client?.name ?? 'Unassigned'}
            {project.client?.company ? ` · ${project.client.company}` : ''}
          </p>
          <ProjectStatusPill status={project.status} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => setEditOpen(true)}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
            Delete
          </button>
          <Link
            href={`/invoices?new=1&client=${project.clientId}&project=${project.id}`}
            className="btn btn-primary"
          >
            <svg viewBox="0 0 24 24">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            New Invoice
          </Link>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span className="tbl-sub">Overall Progress</span>
              <span className="tbl-sub" style={{ fontWeight: 700, color: 'var(--terracotta)' }}>
                {project.progress}%
              </span>
            </div>
            <BigProgressBar progress={project.progress} />
          </div>
          <div style={{ display: 'flex', gap: 40, paddingLeft: 28, borderLeft: '1px solid var(--border)' }}>
            <div>
              <div className="stat-label" style={{ marginBottom: 4 }}>
                Budget
              </div>
              <div className="tbl-mono">{formatCurrency(project.budget)}</div>
            </div>
            <div>
              <div className="stat-label" style={{ marginBottom: 4 }}>
                Started
              </div>
              <div className="tbl-mono" style={{ fontSize: '0.85rem' }}>
                {formatDate(project.startDate)}
              </div>
            </div>
            <div>
              <div className="stat-label" style={{ marginBottom: 4 }}>
                Due
              </div>
              <div
                className="tbl-mono"
                style={{ fontSize: '0.85rem' }}
              >
                {formatDate(project.dueDate)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card">
            <div className="sec-hd" style={{ marginBottom: 18 }}>
              <h2 className="sec-title" style={{ fontSize: '1.1rem' }}>
                Tasks{' '}
                <span style={{ color: 'var(--brown-light)', fontSize: '0.8rem', fontWeight: 400 }}>
                  ({doneCount}/{tasks.length} done)
                </span>
              </h2>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEditingTask(null);
                  setTaskOpen(true);
                }}
              >
                <svg viewBox="0 0 24 24">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Task
              </button>
            </div>

            {tasks.length === 0 ? (
              <Empty
                title="No tasks yet"
                subtitle="Break this project into actionable steps to keep it moving."
                action={
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 8 }}
                    onClick={() => {
                      setEditingTask(null);
                      setTaskOpen(true);
                    }}
                  >
                    Add Task
                  </button>
                }
              />
            ) : (
              <div className="task-list">
                {tasks.map((task) => {
                  const done = task.status === 'COMPLETED';
                  return (
                    <div className="task-item" key={task.id}>
                      <button
                        className={cn('task-check', done && 'done')}
                        onClick={() => toggleTask(task, !done)}
                        aria-label={done ? 'Reopen task' : 'Complete task'}
                      >
                        {done && (
                          <svg viewBox="0 0 24 24">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                      <div className="task-body">
                        <div className={cn('task-title', done && 'done')}>{task.title}</div>
                        <div className="task-meta">
                          <span className={cn('prio-pill', PRIO_CLASS[task.priority])}>
                            {PRIO_LABEL[task.priority]}
                          </span>
                          {task.dueDate && <span>Due {formatDate(task.dueDate)}</span>}
                          {task.description && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 260 }}>{task.description}</span>}
                        </div>
                      </div>
                      <div className="task-actions">
                        <button
                          className="icon-btn"
                          aria-label="Edit task"
                          onClick={() => {
                            setEditingTask(task as Task);
                            setTaskOpen(true);
                          }}
                        >
                          <svg viewBox="0 0 24 24">
                            <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
                          </svg>
                        </button>
                        <button className="icon-btn" aria-label="Delete task" onClick={() => deleteTask(task)}>
                          <svg viewBox="0 0 24 24">
                            <path d="M3 6h18" />
                            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {project.description && (
            <div className="card">
              <h2 className="sec-title" style={{ fontSize: '1.1rem', marginBottom: 12 }}>
                Overview
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--brown-mid)', lineHeight: 1.7 }}>{project.description}</p>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card">
            <div className="sec-hd" style={{ marginBottom: 12 }}>
              <h2 className="sec-title" style={{ fontSize: '1.1rem' }}>
                Invoices
              </h2>
              <Link className="sec-action" href={`/invoices?project=${project.id}`}>
                View all →
              </Link>
            </div>
            <div className="stats-row" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 14 }}>
              <div>
                <div className="stat-label">Invoiced</div>
                <div className="tbl-mono">{formatCurrency(totals.invoiceTotal)}</div>
              </div>
              <div>
                <div className="stat-label">Paid</div>
                <div className="tbl-mono">{formatCurrency(totals.paidTotal)}</div>
              </div>
            </div>
            {invoices.length === 0 ? (
              <Empty
                title="No invoices"
                subtitle="Bill a milestone for this project."
                action={
                  <Link
                    href={`/invoices?new=1&client=${project.clientId}&project=${project.id}`}
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 8 }}
                  >
                    New Invoice
                  </Link>
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {invoices.map((inv) => (
                  <Link key={inv.id} href={`/invoices/${inv.id}`} className="kv-row" style={{ textDecoration: 'none' }}>
                    <span className="kv-k">
                      #{inv.invoiceNumber}
                      {inv.description ? <div className="tbl-sub">{inv.description}</div> : null}
                    </span>
                    <span className="kv-v">
                      <div>{formatCurrency(inv.amount)}</div>
                      <div style={{ marginTop: 4 }}>
                        <InvoiceStatusBadge status={inv.status as never} />
                      </div>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="sec-title" style={{ fontSize: '1.1rem', marginBottom: 14 }}>
              Documents
            </h2>
            {documents.length === 0 ? (
              <Empty title="No documents" subtitle="Uploaded files for this project appear here." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {documents.map((doc) => (
                  <a key={doc.id} href={doc.fileUrl} target="_blank" rel="noreferrer" className="kv-row" style={{ textDecoration: 'none' }}>
                    <span className="kv-k">{doc.name}</span>
                    <span className="kv-v">{formatDate(doc.createdAt)}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="sec-title" style={{ fontSize: '1.1rem', marginBottom: 14 }}>
              Recent Activity
            </h2>
            {activity.length === 0 ? (
              <Empty title="No activity yet" />
            ) : (
              <ActivityFeed items={activity.slice(0, 6).map((a) => ({ ...a, entityId: null }))} />
            )}
          </div>
        </div>
      </div>

      <ProjectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          load();
          showToast('Project updated');
        }}
        project={project}
        clients={clients}
      />

      <TaskFormModal
        open={taskOpen}
        onClose={() => {
          setTaskOpen(false);
          setEditingTask(null);
        }}
        onSaved={() => {
          setTaskOpen(false);
          setEditingTask(null);
          load();
        }}
        projectId={project.id}
        task={editingTask}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this project?"
        message={`This will permanently remove "${project.name}" and its tasks and documents. This action cannot be undone.`}
        confirmLabel="Delete Project"
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
}
