import Link from 'next/link';
import { ClientStatusPill } from '@/components/ui/StatusPills';
import { formatCurrency, initials } from '@/lib/utils';
import type { Client } from '@/types';

export interface ClientWithStats extends Client {
  projectCount?: number;
  totalValue?: number;
  paidAmount?: number;
}

const AV_CLASSES = ['av-t', 'av-e', 'av-m', 'av-g'];

export default function ClientCard({ client }: { client: ClientWithStats }) {
  return (
    <div className="client-card">
      <Link href={`/clients/${client.id}`} style={{ textDecoration: 'none', display: 'block' }}>
        <div className="cc-top">
          <div className={`cc-av ${AV_CLASSES[(client.name.length + client.id.length) % 4]}`}>{initials(client.name)}</div>
          <div className="cc-info">
            <div className="cc-name">{client.name}</div>
            <div className="cc-biz">
              {client.company || client.email || 'No company on file'}
            </div>
          </div>
        </div>
        <div className="cc-stats">
          <div className="cc-stat">
            <div className="cc-sv">{client.projectCount ?? 0}</div>
            <div className="cc-sl">{client.projectCount === 1 ? 'Project' : 'Projects'}</div>
          </div>
          <div className="cc-stat">
            <div className="cc-sv">{formatCurrency(client.totalValue ?? 0)}</div>
            <div className="cc-sl">Total Value</div>
          </div>
          <div className="cc-stat">
            <div className="cc-sv">{formatCurrency(client.paidAmount ?? 0)}</div>
            <div className="cc-sl">Paid</div>
          </div>
          <div className="cc-stat">
            <div className="cc-sv">
              <ClientStatusPill status={client.status} />
            </div>
            <div className="cc-sl">Status</div>
          </div>
        </div>
      </Link>
      <div className="cc-actions">
        <Link href={`/clients/${client.id}`} className="cc-btn">
          View Portal
        </Link>
        <Link href={`/invoices?new=1&client=${client.id}`} className="cc-btn primary">
          Send Invoice
        </Link>
      </div>
    </div>
  );
}
