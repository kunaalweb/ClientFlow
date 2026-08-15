import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyPassword, serializeUser, signSessionToken, createSessionCookie } from '@/lib/auth';
import { loginSchema } from '@/lib/validations';
import { handleError, fail } from '@/lib/http';
import { User } from '@/models';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    await connectDB();
    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).exec();
    if (!user || !user.passwordHash) {
      return fail('Invalid email or password', 401);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return fail('Invalid email or password', 401);
    }

    const token = await signSessionToken({ sub: String(user._id), email: user.email });
    await createSessionCookie(token);

    return NextResponse.json({ success: true, data: { user: serializeUser(user) } });
  } catch (error) {
    return handleError(error);
  }
}
