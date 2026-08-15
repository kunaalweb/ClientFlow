'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { Loading, Error as ErrorState } from '@/components/ui/States';
import StatCard from '@/components/ui/StatCard';
import ProjectCard from '@/components/patterns/ProjectCard';
import ActivityFeed from '@/components/patterns/ActivityFeed';
import { InvoiceStatusBadge } from '@/components/ui/InvoiceBadge';
import { formatCurrency, timeAgo, cn } from '@/lib/utils';
import type { DashboardData } from '@/types';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>('/api/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard. Please try again.'));
  }, []);

  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <Loading label="Loading dashboard…" />;

  const { stats, recentActivity, recentInvoices, activeProjects, firstName } = data;
  const pendingLabel = stats.pendingInvoices === 1 ? '1 pending payment' : `${stats.pendingInvoices} pending payments`;
  const overdueText = stats.overdueAmount > 0 ? ` · ${formatCurrency(stats.overdueAmount)} overdue` : '';

  return (
    <>
      <div className="pg-hd">
        <div className="pg-eyebrow">Admin Dashboard</div>
        <h1 className="pg-title">
          {data.greeting}, <em>{firstName}.</em>
        </h1>
        <p className="pg-sub">
          You have {pendingLabel}
          {overdueText}.
        </p>
      </div>

      <div className="greeting-band">
        <div className="gb-text">
          <h2>
            {stats.pendingInvoices > 0 ? `${stats.pendingInvoices} payment${stats.pendingInvoices === 1 ? '' : 's'} waiting. ` : 'All caught up. '}
            <em>Get paid first.</em>
          </h2>
          <p>
            {stats.overdueAmount > 0
              ? `${formatCurrency(stats.overdueAmount)} is overdue — follow up with your clients now.`
              : 'Your invoices are in good shape — keep the momentum going.'}
          </p>
        </div>
        <div className="gb-actions">
          <Link href="/invoices" className="btn-light">
            <svg viewBox="0 0 24 24">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            View Invoices
          </Link>
          <Link href="/projects?new=1" className="btn-terra">
            <svg viewBox="0 0 24 24">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Project
          </Link>
        </div>
      </div>

      <div className="stats-row">
        <StatCard
          icon='<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
          value={String(stats.totalClients)}
          label="Total Clients"
          delta={`${stats.totalProjects} projects`}
        />
        <StatCard
          icon='<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'
          value={String(stats.activeProjects)}
          label="Active Projects"
          delta={`${stats.totalProjects} total`}
        />
        <StatCard
          icon='<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
          value={formatCurrency(stats.revenue)}
          label="Revenue Collected"
        />
        <StatCard
          icon='<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>'
          value={String(stats.pendingInvoices)}
          label="Pending Invoices"
          delta={stats.overdueAmount > 0 ? `${formatCurrency(stats.overdueAmount)} overdue` : 'Nothing overdue'}
          deltaNeg={stats.overdueAmount > 0}
        />
      </div>

      <div className="sec-hd">
        <h2 className="sec-title">Active Projects</h2>
        <Link className="sec-action" href="/projects">
          View all →
        </Link>
      </div>

      {activeProjects.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <svg viewBox="0 0 24 24">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <h3>No active projects</h3>
            <p>Create a project to start tracking progress with your clients.</p>
            <Link href="/projects?new=1" className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
              New Project
            </Link>
          </div>
        </div>
      ) : (
        <div className="projects-grid">
          {activeProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
          <Link href="/projects?new=1" className="project-card add-card">
            <div className="add-icon">
              <svg viewBox="0 0 24 24">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </div>
            <div className="add-label">Add New Project</div>
            <div className="add-sub">Onboard a client in 2 minutes</div>
          </Link>
        </div>
      )}

      <div className="bottom-row">
        <div className="card">
          <div className="sec-hd" style={{ marginBottom: 18 }}>
            <h2 className="sec-title" style={{ fontSize: '1.1rem' }}>
              Recent Invoices
            </h2>
            <Link className="sec-action" href="/invoices">
              View all →
            </Link>
          </div>
          {recentInvoices.length === 0 ? (
            <div className="empty-state">
              <h3>No invoices yet</h3>
              <p>Create your first invoice when a project reaches a billable milestone.</p>
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <Link href={`/invoices/${inv.id}`}>
                        <div className="tbl-name">#{inv.invoiceNumber}</div>
                        <div className="tbl-sub">{inv.client?.name ?? 'Unknown client'}</div>
                      </Link>
                    </td>
                    <td className="tbl-mono">{formatCurrency(inv.amount)}</td>
                    <td>
                      <InvoiceStatusBadge status={inv.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div className="sec-hd" style={{ marginBottom: 18 }}>
            <h2 className="sec-title" style={{ fontSize: '1.1rem' }}>
              Recent Activity
            </h2>
            <Link className="sec-action" href="/activity">
              View all →
            </Link>
          </div>
          {recentActivity.length === 0 ? (
            <div className="empty-state">
              <h3>No activity yet</h3>
              <p>Your actions across clients, projects, and invoices will appear here.</p>
            </div>
          ) : (
            <ActivityFeed items={recentActivity} />
          )}
        </div>
      </div>
    </>
  );
}
