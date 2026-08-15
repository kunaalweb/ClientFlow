'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import ClientFormModal from '@/components/patterns/ClientFormModal';
import ActivityFeed from '@/components/patterns/ActivityFeed';
import { ProjectStatusPill, ClientStatusPill } from '@/components/ui/StatusPills';
import { BigProgressBar } from '@/components/ui/ProgressBar';
import { InvoiceStatusBadge } from '@/components/ui/InvoiceBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatCurrency, formatDate, initials, isPastDue, cn } from '@/lib/utils';
import type { Client, ActivityType } from '@/types';

interface ClientDetail {
  client: Client;
  projects: Array<{
    id: string;
    name: string;
    status: string;
    progress: number;
    budget: number;
    dueDate: string | null;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    amount: number;
    status: string;
    dueDate: string | null;
    projectId: string;
    projectName: string | null;
  }>;
  documents: Array<{
    id: string;
    name: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    createdAt: string;
  }>;
  activities: Array<{ id: string; type: ActivityType; message: string; createdAt: string }>;
  totals: { projectCount: number; totalValue: number; paidAmount: number };
}

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<ClientDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch<ClientDetail>(`/api/clients/${id}`);
      setData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load client. Please try again.');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/clients/${id}`, { method: 'DELETE' });
      showToast('Client deleted');
      router.push('/clients');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete client', 'error');
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading client…" />;

  const { client, projects, invoices, documents, activities, totals } = data;

  return (
    <>
      <Link href="/clients" className="sec-action" style={{ marginBottom: 18, display: 'inline-block' }}>
        ← Back to clients
      </Link>

      <div className="pg-hd-row" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div className={`cc-av av-t`}>{initials(client.name)}</div>
          <div>
            <h1 className="pg-title" style={{ marginBottom: 2 }}>
              {client.name}.
            </h1>
            <p className="pg-sub">
              {client.company || 'Freelance'}
              {client.email && ` · ${client.email}`}
              {client.phone && ` · ${client.phone}`}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => setEditOpen(true)}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
            Delete
          </button>
          <Link href={`/invoices?new=1&client=${client.id}`} className="btn btn-primary">
            <svg viewBox="0 0 24 24">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            New Invoice
          </Link>
        </div>
      </div>

      <div className="stats-row" style={{ marginBottom: 32 }}>
        <div className="stat-card">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
          <div className="stat-value">{totals.projectCount}</div>
          <div className="stat-label">{totals.projectCount === 1 ? 'Project' : 'Projects'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div className="stat-value">{formatCurrency(totals.totalValue)}</div>
          <div className="stat-label">Total Value</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <div className="stat-value">{formatCurrency(totals.paidAmount)}</div>
          <div className="stat-label">Paid</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
            </svg>
          </div>
          <div className="stat-value" style={{ fontSize: '1.1rem', paddingTop: 10 }}>
            <ClientStatusPill status={client.status} />
          </div>
          <div className="stat-label">Status</div>
        </div>
      </div>

      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card">
            <div className="sec-hd" style={{ marginBottom: 16 }}>
              <h2 className="sec-title" style={{ fontSize: '1.1rem' }}>
                Projects
              </h2>
              <Link className="sec-action" href={`/projects?client=${client.id}`}>
                View all →
              </Link>
            </div>
            {projects.length === 0 ? (
              <Empty
                title="No projects yet"
                subtitle="Create a project to start working with this client."
                action={
                  <Link href={`/projects?new=1&client=${client.id}`} className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
                    New Project
                  </Link>
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="task-item"
                    style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <span className="task-title">{p.name}</span>
                        <ProjectStatusPill status={p.status as never} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <BigProgressBar progress={p.progress} />
                        </div>
                        <span className="tbl-sub" style={{ whiteSpace: 'nowrap' }}>
                          {p.progress}%
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', marginLeft: 16 }}>
                      <div className="tbl-mono">{formatCurrency(p.budget)}</div>
                      <div className="tbl-sub">
                        <span className={cn(isPastDue(p.dueDate) && p.status !== 'COMPLETED' && 'pc-due overdue')}>
                          {p.dueDate ? `Due ${formatDate(p.dueDate)}` : 'No deadline'}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {(client.notes || client.phone || client.email) && (
            <div className="card">
              <h2 className="sec-title" style={{ fontSize: '1.1rem', marginBottom: 14 }}>
                Contact & Notes
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {client.email && (
                  <div className="tbl-sub" style={{ fontSize: '0.8rem' }}>
                    {client.email}
                  </div>
                )}
                {client.phone && (
                  <div className="tbl-sub" style={{ fontSize: '0.8rem' }}>
                    {client.phone}
                  </div>
                )}
                {client.notes && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--brown-mid)', marginTop: 8, lineHeight: 1.6 }}>{client.notes}</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card">
            <div className="sec-hd" style={{ marginBottom: 14 }}>
              <h2 className="sec-title" style={{ fontSize: '1.1rem' }}>
                Invoices
              </h2>
              <Link className="sec-action" href={`/invoices?client=${client.id}`}>
                View all →
              </Link>
            </div>
            {invoices.length === 0 ? (
              <Empty
                title="No invoices"
                subtitle="Bill this client from any project."
                action={
                  <Link href={`/invoices?new=1&client=${client.id}`} className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
                    New Invoice
                  </Link>
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {invoices.slice(0, 5).map((inv) => (
                  <Link
                    key={inv.id}
                    href={`/invoices/${inv.id}`}
                    className="kv-row"
                    style={{ textDecoration: 'none' }}
                  >
                    <span className="kv-k">
                      #{inv.invoiceNumber}
                      {inv.projectName ? <div className="tbl-sub">{inv.projectName}</div> : null}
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
              <Empty title="No documents" subtitle="Files shared with this client appear here." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {documents.slice(0, 5).map((doc) => (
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
            {activities.length === 0 ? (
              <Empty title="No activity yet" />
            ) : (
              <ActivityFeed items={activities.slice(0, 6).map((a) => ({ ...a, entityId: null }))} />
            )}
          </div>
        </div>
      </div>

      <ClientFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={(saved) => {
          setEditOpen(false);
          load();
          showToast('Client updated');
        }}
        client={client}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this client?"
        message={`This will permanently remove ${client.name} and their documents. This action cannot be undone.`}
        confirmLabel="Delete Client"
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
}
