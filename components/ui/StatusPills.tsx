import { cn } from '@/lib/utils';
import type { ProjectStatus, ClientStatus } from '@/types';

const PROJECT_STATUS_CLASS: Record<ProjectStatus, string> = {
  ACTIVE: 'sp-active',
  IN_REVIEW: 'sp-review',
  COMPLETED: 'sp-done',
  ON_HOLD: 'sp-hold'
};

const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  ACTIVE: 'Active',
  IN_REVIEW: 'In Review',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold'
};

const CLIENT_STATUS_CLASS: Record<ClientStatus, string> = {
  ACTIVE: 'sp-active',
  ON_HOLD: 'sp-hold',
  INACTIVE: 'sp-inactive'
};

const CLIENT_STATUS_LABEL: Record<ClientStatus, string> = {
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  INACTIVE: 'Inactive'
};

export function ProjectStatusPill({ status }: { status: ProjectStatus }) {
  return <span className={cn('status-pill', PROJECT_STATUS_CLASS[status] ?? 'sp-hold')}>{PROJECT_STATUS_LABEL[status] ?? status}</span>;
}

export function ClientStatusPill({ status }: { status: ClientStatus }) {
  return <span className={cn('status-pill', CLIENT_STATUS_CLASS[status] ?? 'sp-hold')}>{CLIENT_STATUS_LABEL[status] ?? status}</span>;
}
