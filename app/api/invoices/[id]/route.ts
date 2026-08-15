import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { invoicePatchSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeInvoice } from '@/lib/serialize';
import { Invoice, Client, Project } from '@/models';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    const invoice = await Invoice.findOne({ _id: id, userId: user.id }).lean();
    if (!invoice) return fail('Invoice not found', 404);

    const [client, project] = await Promise.all([
      Client.findOne({ _id: invoice.clientId, userId: user.id }).lean(),
      Project.findOne({ _id: invoice.projectId, userId: user.id }).lean()
    ]);

    return ok(
      serializeInvoice(invoice, {
        client: client
          ? { id: String(client._id), name: client.name, company: client.company ?? '', email: client.email ?? '' }
          : null,
        project: project
          ? { id: String(project._id), name: project.name, status: project.status, progress: project.progress ?? 0 }
          : null
      })
    );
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
    const existing = await Invoice.findOne({ _id: id, userId: user.id });
    if (!existing) return fail('Invoice not found', 404);

    const body = await req.json();
    const parsed = invoicePatchSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { clientId, projectId, issueDate, dueDate, status, ...rest } = parsed.data;

    if (clientId) {
      const client = await Client.findOne({ _id: clientId, userId: user.id }).lean();
      if (!client) return fail('Selected client not found', 404);
    }
    if (projectId) {
      const project = await Project.findOne({ _id: projectId, userId: user.id }).lean();
      if (!project) return fail('Selected project not found', 404);
    }

    const prevStatus = existing.status;

    Object.assign(existing, {
      ...rest,
      ...(clientId !== undefined ? { clientId } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(issueDate !== undefined ? { issueDate: issueDate ? new Date(issueDate) : null } : {}),
      ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {})
    });

    if (status !== undefined) {
      existing.status = status;
      if (status === 'PAID') {
        existing.paidAt = new Date();
      } else if (prevStatus === 'PAID') {
        existing.paidAt = null;
      }
    }

    await existing.save();

    const client = await Client.findOne({ _id: existing.clientId, userId: user.id }).lean();

    if (status === 'PAID' && prevStatus !== 'PAID') {
      await logActivity(
        user.id,
        'INVOICE_PAID',
        `Invoice ${existing.invoiceNumber} of ${existing.amount} ${existing.currency} was marked as paid`,
        String(existing._id)
      );
    } else {
      await logActivity(
        user.id,
        'INVOICE_UPDATED',
        `Invoice ${existing.invoiceNumber} status changed to ${existing.status}`,
        String(existing._id)
      );
    }

    return ok(
      serializeInvoice(existing, {
        client: client ? { id: String(client._id), name: client.name, company: client.company ?? '' } : null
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
    const invoice = await Invoice.findOne({ _id: id, userId: user.id });
    if (!invoice) return fail('Invoice not found', 404);

    const invoiceNumber = invoice.invoiceNumber;
    await Invoice.deleteOne({ _id: id, userId: user.id });

    await logActivity(user.id, 'INVOICE_DELETED', `Invoice ${invoiceNumber} was deleted`);

    return ok({ message: 'Invoice deleted' });
  } catch (e) {
    return handleError(e);
  }
}
