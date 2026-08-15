import { timeAgo } from '@/lib/utils';
import type { ActivityItem, ActivityType } from '@/types';

function iconFor(type: ActivityType): string {
  switch (type) {
    case 'CLIENT_CREATED':
      return '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>';
    case 'CLIENT_UPDATED':
      return '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>';
    case 'CLIENT_DELETED':
      return '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>';
    case 'PROJECT_CREATED':
    case 'PROJECT_UPDATED':
    case 'PROJECT_DELETED':
      return '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>';
    case 'PROJECT_COMPLETED':
      return '<polyline points="20 6 9 17 4 12"/>';
    case 'TASK_CREATED':
    case 'TASK_UPDATED':
      return '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>';
    case 'TASK_COMPLETED':
      return '<polyline points="20 6 9 17 4 12"/>';
    case 'TASK_DELETED':
      return '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>';
    case 'INVOICE_CREATED':
    case 'INVOICE_UPDATED':
      return '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>';
    case 'INVOICE_PAID':
      return '<polyline points="20 6 9 17 4 12"/>';
    case 'INVOICE_DELETED':
      return '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="3" y1="7" x2="21" y2="7"/>';
    case 'DOCUMENT_UPLOADED':
      return '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>';
    case 'DOCUMENT_DELETED':
      return '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>';
    default:
      return '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>';
  }
}

function isGreen(type: ActivityType): boolean {
  return ['PROJECT_COMPLETED', 'TASK_COMPLETED', 'INVOICE_PAID'].includes(type);
}

export default function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div className="activity-list">
      {items.map((item) => (
        <div className="activity-item" key={item.id}>
          <div className="act-line" />
          <div className={`act-icon ${isGreen(item.type) ? 'gi' : ''}`}>
            <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: iconFor(item.type) }} />
          </div>
          <div>
            <div className="act-text">{item.message}</div>
            <div className="act-time">{timeAgo(item.createdAt)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
