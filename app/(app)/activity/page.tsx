'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import ActivityFeed from '@/components/patterns/ActivityFeed';
import type { ActivityItem } from '@/types';

export default function ActivityPage() {
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setError(null);
    setItems(null);
    apiFetch<ActivityItem[]>('/api/activity?limit=100')
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load activity. Please try again.'));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!items) return <Loading label="Loading activity…" />;

  return (
    <>
      <div className="pg-hd-row">
        <div>
          <div className="pg-eyebrow">Workspace</div>
          <h1 className="pg-title">
            Recent <em>activity.</em>
          </h1>
          <p className="pg-sub">A running history of everything you do in ClientFlow.</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>
          <svg viewBox="0 0 24 24">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Refresh
        </button>
      </div>

      <div className="card" style={{ maxWidth: 680 }}>
        {items.length === 0 ? (
          <Empty title="No activity yet" subtitle="Actions across clients, projects, and invoices will show up here." />
        ) : (
          <ActivityFeed items={items} />
        )}
      </div>
    </>
  );
}
