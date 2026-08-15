'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import ClientCard, { type ClientWithStats } from '@/components/patterns/ClientCard';
import ClientFormModal from '@/components/patterns/ClientFormModal';
import { cn } from '@/lib/utils';
import type { Client, ClientStatus } from '@/types';

const STATUS_TABS: Array<{ value: ClientStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Clients' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'INACTIVE', label: 'Inactive' }
];

function ClientsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [clients, setClients] = useState<ClientWithStats[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [status, setStatus] = useState<ClientStatus | 'ALL'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch<ClientWithStats[]>('/api/clients');
      setClients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load clients. Please try again.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (params.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      router.replace('/clients');
    }
  }, [params, router]);

  useEffect(() => {
    if (params.get('q')) setQuery(params.get('q') ?? '');
  }, [params]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!clients) return <Loading label="Loading clients…" />;

  const filtered = clients.filter((c) => {
    const matchesStatus = status === 'ALL' || c.status === status;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.company.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(client: Client) {
    setEditing(client);
    setModalOpen(true);
  }

  return (
    <>
      <div className="pg-hd-row">
        <div>
          <div className="pg-eyebrow">Clients</div>
          <h1 className="pg-title">
            Your <em>clients.</em>
          </h1>
          <p className="pg-sub">Every relationship, tracked in one place.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <svg viewBox="0 0 24 24">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Client
        </button>
      </div>

      <div className="inv-filter-row">
        <div className="search-field">
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            placeholder="Search by name, email, or company…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div style={{ flex: 1 }} />
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            className={cn('filter-tab', status === tab.value && 'active')}
            onClick={() => setStatus(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <Empty
            title={clients.length === 0 ? 'No clients yet' : 'No clients match your search'}
            subtitle={
              clients.length === 0
                ? 'Add your first client to start sending invoices and tracking projects.'
                : 'Try a different name or filter.'
            }
            action={
              clients.length === 0 ? (
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={openNew}>
                  Add Client
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="clients-grid">
          {filtered.map((client) => (
            <div key={client.id} style={{ position: 'relative' }}>
              <ClientCard client={client} />
              <button
                className="icon-btn"
                style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }}
                onClick={() => openEdit(client)}
                aria-label="Edit client"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
                </svg>
              </button>
            </div>
          ))}
          <button className="add-card" onClick={openNew} style={{ border: '1px dashed var(--border)', borderRadius: 14 }}>
            <div className="add-icon">
              <svg viewBox="0 0 24 24">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </div>
            <div className="add-label">Add New Client</div>
            <div className="add-sub">Onboard a client in under a minute</div>
          </button>
        </div>
      )}

      <ClientFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={(saved) => {
          load();
          setEditing(null);
        }}
        client={editing}
      />
    </>
  );
}

export default function ClientsPage() {
  return (
    <Suspense>
      <ClientsInner />
    </Suspense>
  );
}
