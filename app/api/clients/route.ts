import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, created, fail, handleError } from '@/lib/http';
import { clientSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeClient } from '@/lib/serialize';
import { Client, Project, Invoice } from '@/models';

const VALID_STATUSES = ['ACTIVE', 'ON_HOLD', 'INACTIVE'];

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() ?? '';
    const status = searchParams.get('status')?.trim() ?? '';

    const query: Record<string, unknown> = { userId: user.id };
    if (status && VALID_STATUSES.includes(status)) {
      query.status = status;
    }
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: rx }, { email: rx }, { company: rx }];
    }

    const clients = await Client.find(query).sort({ createdAt: -1 }).lean();
    const ids = clients.map((c) => c._id);

    const [projectAgg, paidAgg] = await Promise.all([
      Project.aggregate([
        { $match: { clientId: { $in: ids } } },
        { $group: { _id: '$clientId', projects: { $sum: 1 }, totalValue: { $sum: '$budget' } } }
      ]),
      Invoice.aggregate([
        { $match: { clientId: { $in: ids }, status: 'PAID' } },
        { $group: { _id: '$clientId', paid: { $sum: '$amount' } } }
      ])
    ]);

    const projectMap = new Map(projectAgg.map((r) => [String(r._id), r]));
    const paidMap = new Map(paidAgg.map((r) => [String(r._id), r.paid]));

    const data = clients.map((client) => {
      const key = String(client._id);
      const p = projectMap.get(key);
      return {
        ...serializeClient(client),
        projectCount: p?.projects ?? 0,
        totalValue: p?.totalValue ?? 0,
        paidAmount: paidMap.get(key) ?? 0
      };
    });

    return ok(data);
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
    const parsed = clientSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { name, email, phone, company, status, notes } = parsed.data;

    if (email) {
      const dup = await Client.findOne({ userId: user.id, email }).lean().exec();
      if (dup) return fail('A client with this email already exists', 409);
    }

    const client = await Client.create({ userId: user.id, name, email, phone, company, status, notes });

    await logActivity(user.id, 'CLIENT_CREATED', `Client "${name}" was created`, String(client._id));

    return created(serializeClient(client));
  } catch (e) {
    return handleError(e);
  }
}
