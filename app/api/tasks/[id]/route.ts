import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { taskPatchSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { serializeTask } from '@/lib/serialize';
import { Task, Project } from '@/models';

async function getOwnedTask(userId: string, taskId: string) {
  const task = await Task.findOne({ _id: taskId });
  if (!task) return null;
  const project = await Project.findOne({ _id: task.projectId, userId }).lean();
  if (!project) return null;
  return { task, projectName: project.name };
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    const owned = await getOwnedTask(user.id, id);
    if (!owned) return fail('Task not found', 404);
    const { task } = owned;

    const body = await req.json();
    const parsed = taskPatchSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { projectId, dueDate, ...rest } = parsed.data;

    if (projectId && projectId !== String(task.projectId)) {
      const project = await Project.findOne({ _id: projectId, userId: user.id }).lean();
      if (!project) return fail('Project not found', 404);
    }

    const prevStatus = task.status;

    Object.assign(task, {
      ...rest,
      ...(projectId !== undefined ? { projectId } : {}),
      ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {})
    });

    await task.save();

    const nowCompleted = rest.status === 'COMPLETED' && prevStatus !== 'COMPLETED';
    if (nowCompleted) {
      await logActivity(user.id, 'TASK_COMPLETED', `Task "${task.title}" was completed`, String(task._id));
    } else {
      await logActivity(user.id, 'TASK_UPDATED', `Task "${task.title}" was updated`, String(task._id));
    }

    return ok(serializeTask(task));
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
    const owned = await getOwnedTask(user.id, id);
    if (!owned) return fail('Task not found', 404);
    const { task } = owned;

    const title = task.title;
    await Task.deleteOne({ _id: id });

    await logActivity(user.id, 'TASK_DELETED', `Task "${title}" was deleted`);

    return ok({ message: 'Task deleted' });
  } catch (e) {
    return handleError(e);
  }
}
