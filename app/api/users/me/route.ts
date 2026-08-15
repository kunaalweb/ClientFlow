import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { profileSchema } from '@/lib/validations';
import { logActivity } from '@/lib/activity';
import { User } from '@/models';

export async function GET(): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  return ok(user);
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { name, email } = parsed.data;

    if (email !== user.email) {
      const dup = await User.findOne({ email, _id: { $ne: user.id } }).lean().exec();
      if (dup) return fail('An account with this email already exists', 409);
    }

    const updated = await User.findByIdAndUpdate(user.id, { name, email }, { new: true }).lean();
    if (!updated) return fail('User not found', 404);

    await logActivity(user.id, 'USER_UPDATED', 'Profile was updated');

    return ok({
      id: String(updated._id),
      name: updated.name,
      email: updated.email,
      avatar: updated.avatar ?? null,
      createdAt: updated.createdAt
    });
  } catch (e) {
    return handleError(e);
  }
}
