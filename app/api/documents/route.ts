import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, handleError } from '@/lib/http';
import { serializeDocument } from '@/lib/serialize';
import { Document, Client, Project } from '@/models';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId')?.trim() ?? '';

    const query: Record<string, unknown> = { userId: user.id };
    if (projectId) {
      const project = await Project.findOne({ _id: projectId, userId: user.id }).lean();
      if (!project) return ok([]);
      query.projectId = projectId;
    }

    const documents = await Document.find(query).sort({ createdAt: -1 }).lean();

    const [clientIds, projectIds] = [
      [...new Set(documents.filter((d) => d.clientId).map((d) => String(d.clientId)))],
      [...new Set(documents.filter((d) => d.projectId).map((d) => String(d.projectId)))]
    ];

    const [clients, projects] = await Promise.all([
      clientIds.length ? Client.find({ _id: { $in: clientIds }, userId: user.id }).lean() : [],
      projectIds.length ? Project.find({ _id: { $in: projectIds }, userId: user.id }).lean() : []
    ]);

    const clientMap = new Map(clients.map((c) => [String(c._id), c]));
    const projectMap = new Map(projects.map((p) => [String(p._id), p]));

    const data = documents.map((doc) =>
      serializeDocument(doc, {
        client: doc.clientId
          ? clientMap.get(String(doc.clientId))
            ? { id: String(doc.clientId), name: clientMap.get(String(doc.clientId))!.name }
            : null
          : null,
        project: doc.projectId
          ? projectMap.get(String(doc.projectId))
            ? { id: String(doc.projectId), name: projectMap.get(String(doc.projectId))!.name }
            : null
          : null
      })
    );

    return ok(data);
  } catch (e) {
    return handleError(e);
  }
}
