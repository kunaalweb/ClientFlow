import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, created, fail, handleError } from '@/lib/http';
import { taskSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeTask } from '@/lib/serialize';
import { Task, Project } from '@/models';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const body = await req.json();
    const parsed = taskSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { projectId, title, description, status, priority, dueDate } = parsed.data;

    const project = await Project.findOne({ _id: projectId, userId: user.id }).lean();
    if (!project) return fail('Project not found', 404);

    const task = await Task.create({
      projectId,
      title,
      description,
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate) : null
    });

    await logActivity(user.id, 'TASK_CREATED', `Task "${title}" was created for project "${project.name}"`, String(task._id));

    return created(serializeTask(task));
  } catch (e) {
    return handleError(e);
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) return fail('projectId query parameter is required', 400);

    const project = await Project.findOne({ _id: projectId, userId: user.id }).lean();
    if (!project) return fail('Project not found', 404);

    const tasks = await Task.find({ projectId }).sort({ createdAt: -1 }).lean();
    return ok(tasks.map(serializeTask));
  } catch (e) {
    return handleError(e);
  }
}
