import Link from 'next/link';
import { ProjectStatusPill } from '@/components/ui/StatusPills';
import { MilestoneBar } from '@/components/ui/ProgressBar';
import { formatCurrency, formatDate, initials, isPastDue, cn } from '@/lib/utils';
import type { Project } from '@/types';

const INIT_CLASSES = ['', 'alt', 'alt2', 'alt3'];

export default function ProjectCard({ project }: { project: Project }) {
  const clientName = project.client?.name ?? 'Unassigned';
  const due = project.dueDate;

  return (
    <Link href={`/projects/${project.id}`} className="project-card" style={{ display: 'block' }}>
      <div className="pc-top">
        <div className={`pc-init ${INIT_CLASSES[(project.name.length + project.id.length) % 4]}`}>{initials(project.name)}</div>
        <ProjectStatusPill status={project.status} />
      </div>
      <div className="pc-name">{project.name}</div>
      <div className="pc-client">
        {clientName}
        {project.client?.company ? ` · ${project.client.company}` : ''}
      </div>
      <div className="milestones">
        <MilestoneBar progress={project.progress} />
      </div>
      <div className="pc-footer">
        <div className="pc-amount">
          {formatCurrency(project.budget)}
          <small>Budget</small>
        </div>
        <span className={cn('pc-due', isPastDue(due) && project.status !== 'COMPLETED' && 'overdue')}>
          {project.status === 'COMPLETED' ? 'Delivered ✓' : due ? `Due ${formatDate(due)}` : 'No deadline'}
        </span>
      </div>
    </Link>
  );
}
