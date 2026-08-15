import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, created, fail, handleError } from '@/lib/http';
import { projectSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeProject } from '@/lib/serialize';
import { Project, Client } from '@/models';

const VALID_STATUSES = ['ACTIVE', 'IN_REVIEW', 'COMPLETED', 'ON_HOLD'];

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

    const projects = await Project.find(query).sort({ createdAt: -1 }).lean();

    const clientIds = [...new Set(projects.map((p) => String(p.clientId)))];
    const clients = clientIds.length
      ? await Client.find({ _id: { $in: clientIds }, userId: user.id }).lean()
      : [];

    const clientMap = new Map(clients.map((c) => [String(c._id), c]));

    let filtered = projects;
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filtered = projects.filter((p) => {
        const client = clientMap.get(String(p.clientId));
        return rx.test(p.name) || (client ? rx.test(client.name) || rx.test(client.company ?? '') : false);
      });
    }

    const data = filtered.map((project) => {
      const client = clientMap.get(String(project.clientId));
      return serializeProject(project, {
        client: client
          ? { id: String(client._id), name: client.name, company: client.company ?? '', email: client.email ?? '' }
          : null
      });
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
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { clientId, name, description, status, progress, startDate, dueDate, budget } = parsed.data;

    const client = await Client.findOne({ _id: clientId, userId: user.id }).lean();
    if (!client) return fail('Assigned client not found', 404);

    const project = await Project.create({
      userId: user.id,
      clientId,
      name,
      description,
      status,
      progress,
      startDate: startDate ? new Date(startDate) : null,
      dueDate: dueDate ? new Date(dueDate) : null,
      budget
    });

    await logActivity(user.id, 'PROJECT_CREATED', `Project "${name}" was created for ${client.name}`, String(project._id));

    return created(
      serializeProject(project, {
        client: { id: String(client._id), name: client.name, company: client.company ?? '', email: client.email ?? '' }
      })
    );
  } catch (e) {
    return handleError(e);
  }
}
