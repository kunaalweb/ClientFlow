import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, handleError } from '@/lib/http';
import { serializeProject, serializeInvoice, serializeActivity } from '@/lib/serialize';
import { Client, Project, Invoice, Activity } from '@/models';
import { reconcileOverdue } from '@/lib/reconcile';

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export async function GET(): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    await reconcileOverdue(user.id);

    const userId = user.id;

    const [totalClients, totalProjects, activeProjects, invoices, recentActivity] = await Promise.all([
      Client.countDocuments({ userId }),
      Project.countDocuments({ userId }),
      Project.countDocuments({ userId, status: { $in: ['ACTIVE', 'IN_REVIEW'] } }),
      Invoice.find({ userId }).lean(),
      Activity.find({ userId }).sort({ createdAt: -1 }).limit(8).lean()
    ]);

    const revenue = invoices.filter((i) => i.status === 'PAID').reduce((sum, i) => sum + i.amount, 0);
    const pendingInvoices = invoices.filter((i) => ['SENT', 'OVERDUE'].includes(i.status)).length;
    const overdueAmount = invoices.filter((i) => i.status === 'OVERDUE').reduce((sum, i) => sum + i.amount, 0);

    const activeProjectDocs = await Project.find({ userId, status: { $in: ['ACTIVE', 'IN_REVIEW'] } })
      .sort({ updatedAt: -1 })
      .limit(3)
      .lean();

    const clientIds = activeProjectDocs.map((p) => String(p.clientId));
    const clients = clientIds.length
      ? await Client.find({ _id: { $in: clientIds }, userId }).lean()
      : [];
    const clientMap = new Map(clients.map((c) => [String(c._id), c]));

    const recentInvoiceDocs = await Invoice.find({ userId }).sort({ createdAt: -1 }).limit(5).lean();
    const recentInvoiceClientIds = recentInvoiceDocs.map((i) => String(i.clientId));
    const recentClients = recentInvoiceClientIds.length
      ? await Client.find({ _id: { $in: recentInvoiceClientIds }, userId }).lean()
      : [];
    const recentClientMap = new Map(recentClients.map((c) => [String(c._id), c]));

    const firstName = user.name.split(' ')[0];

    return ok({
      user,
      greeting: greetingForHour(new Date().getHours()),
      stats: {
        totalClients,
        totalProjects,
        activeProjects,
        pendingInvoices,
        overdueAmount,
        revenue
      },
      activeProjects: activeProjectDocs.map((p) =>
        serializeProject(p, {
          client: clientMap.get(String(p.clientId))
            ? {
                id: String(clientMap.get(String(p.clientId))!._id),
                name: clientMap.get(String(p.clientId))!.name,
                company: clientMap.get(String(p.clientId))!.company ?? ''
              }
            : null
        })
      ),
      recentInvoices: recentInvoiceDocs.map((i) =>
        serializeInvoice(i, {
          client: recentClientMap.get(String(i.clientId))
            ? {
                id: String(recentClientMap.get(String(i.clientId))!._id),
                name: recentClientMap.get(String(i.clientId))!.name,
                company: recentClientMap.get(String(i.clientId))!.company ?? ''
              }
            : null
        })
      ),
      recentActivity: recentActivity.map(serializeActivity),
      firstName
    });
  } catch (e) {
    return handleError(e);
  }
}
