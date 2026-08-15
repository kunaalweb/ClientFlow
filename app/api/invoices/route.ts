import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, created, fail, handleError } from '@/lib/http';
import { invoiceSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeInvoice } from '@/lib/serialize';
import { Invoice, Client, Project } from '@/models';
import { reconcileOverdue } from '@/lib/reconcile';

const VALID_STATUSES = ['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'];

async function generateInvoiceNumber(): Promise<string> {
  const suffix = Date.now().toString().slice(-6);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = `INV-${suffix}${attempt === 0 ? '' : `-${attempt}`}`;
    const existing = await Invoice.findOne({ invoiceNumber: candidate }).lean().exec();
    if (!existing) return candidate;
  }
  return `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    await reconcileOverdue(user.id);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status')?.trim() ?? '';

    const query: Record<string, unknown> = { userId: user.id };
    if (status && VALID_STATUSES.includes(status)) {
      query.status = status;
    }

    const invoices = await Invoice.find(query).sort({ createdAt: -1 }).lean();

    const [clientIds, projectIds] = [
      [...new Set(invoices.map((i) => String(i.clientId)))],
      [...new Set(invoices.map((i) => String(i.projectId)))]
    ];

    const [clients, projects] = await Promise.all([
      clientIds.length ? Client.find({ _id: { $in: clientIds }, userId: user.id }).lean() : [],
      projectIds.length ? Project.find({ _id: { $in: projectIds }, userId: user.id }).lean() : []
    ]);

    const clientMap = new Map(clients.map((c) => [String(c._id), c]));
    const projectMap = new Map(projects.map((p) => [String(p._id), p]));

    const data = invoices.map((invoice) =>
      serializeInvoice(invoice, {
        client: clientMap.get(String(invoice.clientId))
          ? {
              id: String(clientMap.get(String(invoice.clientId))!._id),
              name: clientMap.get(String(invoice.clientId))!.name,
              company: clientMap.get(String(invoice.clientId))!.company ?? ''
            }
          : null,
        project: projectMap.get(String(invoice.projectId))
          ? {
              id: String(projectMap.get(String(invoice.projectId))!._id),
              name: projectMap.get(String(invoice.projectId))!.name
            }
          : null
      })
    );

    const totalInvoiced = invoices.filter((i) => i.status !== 'CANCELLED').reduce((s, i) => s + i.amount, 0);
    const totalCollected = invoices.filter((i) => i.status === 'PAID').reduce((s, i) => s + i.amount, 0);
    const awaiting = invoices.filter((i) => i.status === 'SENT').reduce((s, i) => s + i.amount, 0);
    const overdue = invoices.filter((i) => i.status === 'OVERDUE').reduce((s, i) => s + i.amount, 0);

    const summary = {
      totalInvoiced,
      totalCollected,
      awaiting,
      overdue,
      counts: {
        total: invoices.length,
        paid: invoices.filter((i) => i.status === 'PAID').length,
        pending: invoices.filter((i) => ['SENT', 'OVERDUE'].includes(i.status)).length,
        overdue: invoices.filter((i) => i.status === 'OVERDUE').length,
        draft: invoices.filter((i) => i.status === 'DRAFT').length
      }
    };

    return ok({ invoices: data, summary });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const body = await req.json();
    const parsed = invoiceSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { clientId, projectId, description, amount, currency, status, issueDate, dueDate } = parsed.data;

    const client = await Client.findOne({ _id: clientId, userId: user.id }).lean();
    if (!client) return fail('Selected client not found', 404);

    const project = await Project.findOne({ _id: projectId, userId: user.id, clientId }).lean();
    if (!project) return fail('Selected project not found for this client', 404);

    const invoiceNumber = await generateInvoiceNumber();

    const invoice = await Invoice.create({
      userId: user.id,
      clientId,
      projectId,
      invoiceNumber,
      description,
      amount,
      currency,
      status,
      issueDate: issueDate ? new Date(issueDate) : new Date(),
      dueDate: dueDate ? new Date(dueDate) : null
    });

    await logActivity(
      user.id,
      'INVOICE_CREATED',
      `Invoice ${invoiceNumber} for ${amount} ${currency} was created for ${client.name}`,
      String(invoice._id)
    );

    return created(
      serializeInvoice(invoice, {
        client: { id: String(client._id), name: client.name, company: client.company ?? '' },
        project: { id: String(project._id), name: project.name }
      })
    );
  } catch (e) {
    return handleError(e);
  }
}
