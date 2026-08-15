import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { projectPatchSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeProject } from '@/lib/serialize';
import { Project, Client, Task, Invoice, Document, Activity } from '@/models';
import { reconcileOverdue } from '@/lib/reconcile';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    await reconcileOverdue(user.id);

    const project = await Project.findOne({ _id: id, userId: user.id }).lean();
    if (!project) return fail('Project not found', 404);

    const client = await Client.findOne({ _id: project.clientId, userId: user.id }).lean();

    const [tasks, invoices, documents, activity] = await Promise.all([
      Task.find({ projectId: id }).sort({ createdAt: -1 }).lean(),
      Invoice.find({ projectId: id, userId: user.id }).sort({ createdAt: -1 }).lean(),
      Document.find({ projectId: id, userId: user.id }).sort({ createdAt: -1 }).lean(),
      Activity.find({ userId: user.id, entityId: id }).sort({ createdAt: -1 }).limit(20).lean()
    ]);

    const invoiceTotal = invoices.reduce((sum, i) => sum + i.amount, 0);
    const paidTotal = invoices.filter((i) => i.status === 'PAID').reduce((sum, i) => sum + i.amount, 0);

    return ok({
      project: serializeProject(project, {
        client: client
          ? { id: String(client._id), name: client.name, company: client.company ?? '', email: client.email ?? '' }
          : null
      }),
      tasks: tasks.map((t) => ({
        id: String(t._id),
        projectId: String(t.projectId),
        title: t.title,
        description: t.description ?? '',
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate ?? null,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt
      })),
      invoices: invoices.map((i) => ({
        id: String(i._id),
        invoiceNumber: i.invoiceNumber,
        description: i.description,
        amount: i.amount,
        status: i.status,
        issueDate: i.issueDate ?? null,
        dueDate: i.dueDate ?? null,
        paidAt: i.paidAt ?? null,
        clientId: String(i.clientId)
      })),
      documents: documents.map((d) => ({
        id: String(d._id),
        name: d.name,
        fileUrl: d.fileUrl,
        fileType: d.fileType,
        fileSize: d.fileSize,
        createdAt: d.createdAt
      })),
      activity: activity.map((a) => ({
        id: String(a._id),
        type: a.type,
        message: a.message,
        createdAt: a.createdAt
      })),
      totals: {
        invoiceTotal,
        paidTotal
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
    const existing = await Project.findOne({ _id: id, userId: user.id });
    if (!existing) return fail('Project not found', 404);

    const body = await req.json();
    const parsed = projectPatchSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    if (parsed.data.clientId) {
      const client = await Client.findOne({ _id: parsed.data.clientId, userId: user.id }).lean();
      if (!client) return fail('Assigned client not found', 404);
    }

    const { startDate, dueDate, clientId, ...rest } = parsed.data;

    const prevStatus = existing.status;

    Object.assign(existing, {
      ...rest,
      ...(clientId !== undefined ? { clientId } : {}),
      ...(startDate !== undefined ? { startDate: startDate ? new Date(startDate) : null } : {}),
      ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {})
    });

    const nowCompleted = rest.status === 'COMPLETED' && prevStatus !== 'COMPLETED';

    await existing.save();

    const client = await Client.findOne({ _id: existing.clientId, userId: user.id }).lean();

    if (nowCompleted) {
      await logActivity(user.id, 'PROJECT_COMPLETED', `Project "${existing.name}" was completed`, String(existing._id));
    } else if (rest.status && rest.status !== prevStatus) {
      await logActivity(user.id, 'PROJECT_UPDATED', `Project "${existing.name}" was updated`, String(existing._id));
    } else {
      await logActivity(user.id, 'PROJECT_UPDATED', `Project "${existing.name}" progress updated to ${existing.progress}%`, String(existing._id));
    }

    return ok(
      serializeProject(existing, {
        client: client
          ? { id: String(client._id), name: client.name, company: client.company ?? '', email: client.email ?? '' }
          : null
      })
    );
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
    const project = await Project.findOne({ _id: id, userId: user.id });
    if (!project) return fail('Project not found', 404);

    const invoiceCount = await Invoice.countDocuments({ projectId: id, userId: user.id });
    if (invoiceCount > 0) {
      return fail(
        `Cannot delete this project — ${invoiceCount} invoice${invoiceCount === 1 ? '' : 's'} depend on it. Delete the invoices first.`,
        409
      );
    }

    const name = project.name;
    await Promise.all([
      Task.deleteMany({ projectId: id }),
      Document.deleteMany({ projectId: id, userId: user.id })
    ]);
    await Project.deleteOne({ _id: id, userId: user.id });

    await logActivity(user.id, 'PROJECT_DELETED', `Project "${name}" was deleted`);

    return ok({ message: 'Project deleted' });
  } catch (e) {
    return handleError(e);
  }
}
