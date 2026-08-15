'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Loading, Error as ErrorState, Empty } from '@/components/ui/States';
import { formatDateTime } from '@/lib/utils';
import type { AppDocument, Project } from '@/types';

function fileIcon(fileType: string): { cls: string; label: string } {
  const t = (fileType || '').toLowerCase();
  if (t.includes('pdf')) return { cls: 'fi-pdf', label: 'PDF' };
  if (t.includes('zip')) return { cls: 'fi-zip', label: 'ZIP' };
  if (t.startsWith('image/')) return { cls: 'fi-img', label: 'IMG' };
  return { cls: 'fi-fig', label: 'FIG' };
}

function formatSize(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export default function DocumentsPage() {
  const { showToast } = useToast();
  const [docs, setDocs] = useState<AppDocument[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [projectId, setProjectId] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [docData, projectData] = await Promise.all([
        apiFetch<AppDocument[]>('/api/documents'),
        apiFetch<Project[]>('/api/projects')
      ]);
      setDocs(docData);
      setProjects(projectData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load documents. Please try again.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        if (projectId) form.append('projectId', projectId);
        await apiFetch('/api/documents/upload', { method: 'POST', body: form });
      }
      showToast(files.length === 1 ? 'File uploaded' : `${files.length} files uploaded`);
      setProjectId('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function deleteDoc(doc: AppDocument) {
    if (!window.confirm(`Delete "${doc.name}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      showToast('Document deleted');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete document', 'error');
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!docs) return <Loading label="Loading documents…" />;

  return (
    <>
      <div className="pg-hd-row">
        <div>
          <div className="pg-eyebrow">Workspace</div>
          <h1 className="pg-title">
            Files & <em>documents.</em>
          </h1>
          <p className="pg-sub">Contracts, briefs, and deliverables — all in one place.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          <svg viewBox="0 0 24 24">
            <polyline points="16 16 12 12 8 16" />
            <line x1="12" y1="12" x2="12" y2="21" />
            <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
          </svg>
          {uploading ? 'Uploading…' : 'Upload File'}
        </button>
      </div>

      <div className="upload-drop" onClick={() => fileInputRef.current?.click()}>
        <svg viewBox="0 0 24 24">
          <polyline points="16 16 12 12 8 16" />
          <line x1="12" y1="12" x2="12" y2="21" />
          <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
        </svg>
        <p>Click to upload, or drag and drop files here</p>
        <small>Max 50 MB per file · PDF, Figma, ZIP, images and more</small>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <div className="form-group" style={{ maxWidth: 320, marginBottom: 28 }}>
        <label>ATTACH TO PROJECT (OPTIONAL)</label>
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">No project — keep general</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} {p.client?.name ? `(${p.client.name})` : ''}
            </option>
          ))}
        </select>
      </div>

      {docs.length === 0 ? (
        <div className="card">
          <Empty title="No documents yet" subtitle="Upload contracts, briefs, or deliverables to share with clients." />
        </div>
      ) : (
        <div className="files-grid">
          {docs.map((doc) => {
            const icon = fileIcon(doc.fileType);
            return (
              <div className="file-card" key={doc.id} style={{ position: 'relative' }}>
                <a href={doc.fileUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', display: 'block' }}>
                  <div className={`file-icon ${icon.cls}`}>{icon.label}</div>
                  <div className="file-name">{doc.name}</div>
                  <div className="file-meta">
                    {formatSize(doc.fileSize)} · {formatDateTime(doc.createdAt)}
                  </div>
                  {doc.project?.name && <span className="file-project">{doc.project.name}</span>}
                </a>
                <button
                  className="icon-btn"
                  style={{ position: 'absolute', top: 14, right: 14 }}
                  onClick={() => deleteDoc(doc)}
                  aria-label="Delete document"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M3 6h18" />
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
