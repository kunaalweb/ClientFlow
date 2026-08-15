import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, handleError } from '@/lib/http';
import { serializeActivity } from '@/lib/serialize';
import { Activity } from '@/models';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 100);

    const activities = await Activity.find({ userId: user.id }).sort({ createdAt: -1 }).limit(limit).lean();

    return ok(activities.map(serializeActivity));
  } catch (e) {
    return handleError(e);
  }
}
