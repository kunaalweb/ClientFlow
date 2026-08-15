import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { logActivity } from '@/lib/activity';
import { deleteFile } from '@/lib/storage';
import { Document } from '@/models';

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  const { id } = await context.params;

  try {
    await connectDB();
    const doc = await Document.findOne({ _id: id, userId: user.id });
    if (!doc) return fail('Document not found', 404);

    const name = doc.name;
    await deleteFile(doc.storageKey ?? null);
    await Document.deleteOne({ _id: id, userId: user.id });

    await logActivity(user.id, 'DOCUMENT_DELETED', `Document "${name}" was deleted`);

    return ok({ message: 'Document deleted' });
  } catch (e) {
    return handleError(e);
  }
}
