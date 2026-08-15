import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAuth, ok, fail, handleError } from '@/lib/http';
import { changePasswordSchema } from '@/lib/validations';
import { verifyPassword, hashPassword } from '@/lib/auth';
import { User } from '@/models';

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    const { currentPassword, newPassword } = parsed.data;

    const dbUser = await User.findById(user.id).exec();
    if (!dbUser) return fail('User not found', 404);

    const valid = await verifyPassword(currentPassword, dbUser.passwordHash);
    if (!valid) return fail('Current password is incorrect', 400);

    dbUser.passwordHash = await hashPassword(newPassword);
    await dbUser.save();

    return ok({ message: 'Password updated' });
  } catch (e) {
    return handleError(e);
  }
}
