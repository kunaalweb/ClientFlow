import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { clientSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeClient } from '@/lib/serialize';
import { Client, Project, Invoice, Document, Activity } from '@/models';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    const client = await Client.findOne({ _id: id, userId: user.id }).lean();
    if (!client) return fail('Client not found', 404);

    const clientId = client._id;

    const [projects, invoices, documents] = await Promise.all([
      Project.find({ clientId, userId: user.id }).sort({ createdAt: -1 }).lean(),
      Invoice.find({ clientId, userId: user.id }).sort({ createdAt: -1 }).lean(),
      Document.find({ clientId, userId: user.id }).sort({ createdAt: -1 }).lean()
    ]);

    const projectIds = projects.map((p) => p._id);
    const invoiceIds = invoices.map((i) => i._id);
    const documentIds = documents.map((d) => d._id);

    const entityIds = [clientId, ...projectIds, ...invoiceIds, ...documentIds];

    const activities = await Activity.find({ userId: user.id, entityId: { $in: entityIds } })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const paidTotal = await Invoice.aggregate([
      { $match: { clientId, userId: user.id, status: 'PAID' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    return ok({
      client: serializeClient(client),
      projects: projects.map((p) => ({
        id: String(p._id),
        name: p.name,
        status: p.status,
        progress: p.progress ?? 0,
        budget: p.budget ?? 0,
        dueDate: p.dueDate ?? null
      })),
      invoices: invoices.map((i) => ({
        id: String(i._id),
        invoiceNumber: i.invoiceNumber,
        amount: i.amount,
        status: i.status,
        dueDate: i.dueDate ?? null,
        projectId: String(i.projectId),
        projectName: projects.find((p) => String(p._id) === String(i.projectId))?.name ?? null
      })),
      documents: documents.map((d) => ({
        id: String(d._id),
        name: d.name,
        fileUrl: d.fileUrl,
        fileType: d.fileType,
        fileSize: d.fileSize,
        createdAt: d.createdAt
      })),
      activities: activities.map((a) => ({
        id: String(a._id),
        type: a.type,
        message: a.message,
        createdAt: a.createdAt
      })),
      totals: {
        projectCount: projects.length,
        totalValue: projects.reduce((sum, p) => sum + (p.budget ?? 0), 0),
        paidAmount: paidTotal[0]?.total ?? 0
      }
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    const existing = await Client.findOne({ _id: id, userId: user.id });
    if (!existing) return fail('Client not found', 404);

    const body = await req.json();
    const parsed = clientSchema.partial().safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { email, ...rest } = parsed.data;
    const updates: Record<string, unknown> = { ...rest };
    if (email !== undefined && email !== existing.email) {
      if (email) {
        const dup = await Client.findOne({ userId: user.id, email, _id: { $ne: existing._id } }).lean().exec();
        if (dup) return fail('A client with this email already exists', 409);
      }
      updates.email = email;
    }

    Object.assign(existing, updates);
    await existing.save();

    await logActivity(user.id, 'CLIENT_UPDATED', `Client "${existing.name}" was updated`, String(existing._id));

    return ok(serializeClient(existing));
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    const client = await Client.findOne({ _id: id, userId: user.id });
    if (!client) return fail('Client not found', 404);

    const [projectCount, invoiceCount] = await Promise.all([
      Project.countDocuments({ clientId: id, userId: user.id }),
      Invoice.countDocuments({ clientId: id, userId: user.id })
    ]);

    if (projectCount > 0) {
      return fail(
        `Cannot delete this client — ${projectCount} project${projectCount === 1 ? '' : 's'} depend${projectCount === 1 ? 's' : ''} on them. Remove the projects first.`,
        409
      );
    }
    if (invoiceCount > 0) {
      return fail(
        `Cannot delete this client — ${invoiceCount} invoice${invoiceCount === 1 ? '' : 's'} depend on them. Delete the invoices first.`,
        409
      );
    }

    const name = client.name;
    await Document.deleteMany({ clientId: id, userId: user.id });
    await Client.deleteOne({ _id: id, userId: user.id });

    await logActivity(user.id, 'CLIENT_DELETED', `Client "${name}" was deleted`);

    return ok({ message: 'Client deleted' });
  } catch (e) {
    return handleError(e);
  }
}
