import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, created, fail, handleError } from '@/lib/http';
import { logActivity } from '@/lib/activity';
import { saveFile } from '@/lib/storage';
import { serializeDocument } from '@/lib/serialize';
import { Document, Project, Client } from '@/models';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const form = await req.formData();
    const file = form.get('file');
    const projectIdRaw = form.get('projectId');
    const clientIdRaw = form.get('clientId');

    if (!(file instanceof File)) {
      return fail('No file provided', 400);
    }
    if (file.size > MAX_FILE_SIZE) {
      return fail('File is too large. Maximum size is 50 MB.', 400);
    }
    if (file.size === 0) {
      return fail('File is empty', 400);
    }

    let projectId: string | null = null;
    let clientId: string | null = null;

    if (typeof projectIdRaw === 'string' && projectIdRaw.trim()) {
      const project = await Project.findOne({ _id: projectIdRaw.trim(), userId: user.id }).lean();
      if (!project) return fail('Selected project not found', 404);
      projectId = projectIdRaw.trim();
      clientId = String(project.clientId);
    }

    if (typeof clientIdRaw === 'string' && clientIdRaw.trim() && !clientId) {
      const client = await Client.findOne({ _id: clientIdRaw.trim(), userId: user.id }).lean();
      if (!client) return fail('Selected client not found', 404);
      clientId = clientIdRaw.trim();
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await saveFile(buffer, file.name);

    const doc = await Document.create({
      userId: user.id,
      clientId,
      projectId,
      name: file.name,
      fileUrl: stored.url,
      fileType: file.type || '',
      fileSize: stored.size,
      storageKey: stored.storageKey
    });

    const project = projectId ? await Project.findOne({ _id: projectId, userId: user.id }).lean() : null;

    await logActivity(
      user.id,
      'DOCUMENT_UPLOADED',
      project
        ? `Document "${file.name}" was uploaded to project "${project.name}"`
        : `Document "${file.name}" was uploaded`,
      String(doc._id)
    );

    return created(
      serializeDocument(doc, {
        project: project ? { id: String(project._id), name: project.name } : null
      })
    );
  } catch (e) {
    return handleError(e);
  }
}
