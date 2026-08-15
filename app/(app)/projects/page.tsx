'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import ProjectCard from '@/components/patterns/ProjectCard';
import ProjectFormModal from '@/components/patterns/ProjectFormModal';
import { cn } from '@/lib/utils';
import type { Project, ProjectStatus } from '@/types';

const STATUS_TABS: Array<{ value: ProjectStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Projects' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' }
];

function ProjectsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [clients, setClients] = useState<Array<{ id: string; name: string; company: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [status, setStatus] = useState<ProjectStatus | 'ALL'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [initialClientId, setInitialClientId] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState<Project | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [projectData, clientData] = await Promise.all([
        apiFetch<Project[]>('/api/projects'),
        apiFetch<Array<{ id: string; name: string; company: string }>>('/api/clients')
      ]);
      setProjects(projectData);
      setClients(clientData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects. Please try again.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (params.get('new') === '1') {
      setEditing(null);
      setInitialClientId(params.get('client') ?? undefined);
      setModalOpen(true);
      router.replace('/projects');
    }
  }, [params, router]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!projects) return <Loading label="Loading projects…" />;

  const filtered = projects.filter((p) => {
    const matchesStatus = status === 'ALL' || p.status === status;
    const q = query.trim().toLowerCase();
    const clientName = p.client?.name ?? '';
    const matchesQuery = !q || p.name.toLowerCase().includes(q) || clientName.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  function openNew() {
    setEditing(null);
    setInitialClientId(undefined);
    setModalOpen(true);
  }

  function openEdit(project: Project) {
    setEditing(project);
    setModalOpen(true);
  }

  return (
    <>
      <div className="pg-hd-row">
        <div>
          <div className="pg-eyebrow">Projects</div>
          <h1 className="pg-title">
            Active <em>work.</em>
          </h1>
          <p className="pg-sub">Every engagement, from kickoff to delivery.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <svg viewBox="0 0 24 24">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Project
        </button>
      </div>

      <div className="inv-filter-row">
        <div className="search-field">
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            placeholder="Search projects or clients…"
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
            title={projects.length === 0 ? 'No projects yet' : 'No projects match your search'}
            subtitle={
              projects.length === 0
                ? 'Create your first project to assign work to a client.'
                : 'Try a different name or filter.'
            }
            action={
              projects.length === 0 ? (
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={openNew}>
                  New Project
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map((project) => (
            <div key={project.id} style={{ position: 'relative' }}>
              <ProjectCard project={project} />
              <button
                className="icon-btn"
                style={{ position: 'absolute', top: 14, right: 14, zIndex: 2 }}
                onClick={() => openEdit(project)}
                aria-label="Edit project"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
                </svg>
              </button>
            </div>
          ))}
          <button
            className="add-card"
            onClick={openNew}
            style={{ border: '1px dashed var(--border)', borderRadius: 14, minHeight: 210 }}
          >
            <div className="add-icon">
              <svg viewBox="0 0 24 24">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </div>
            <div className="add-label">Add New Project</div>
            <div className="add-sub">Onboard a client in 2 minutes</div>
          </button>
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={() => {
          setModalOpen(false);
          setEditing(null);
          load();
        }}
        project={editing}
        clients={clients}
        initialClientId={initialClientId}
      />
    </>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense>
      <ProjectsInner />
    </Suspense>
  );
}
