import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { hashPassword, serializeUser, signSessionToken, createSessionCookie } from '@/lib/auth';
import { registerSchema } from '@/lib/validations';
import { handleError, fail } from '@/lib/http';
import { User } from '@/models';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input', 400);
    }

    await connectDB();
    const { name, email, password } = parsed.data;

    const existing = await User.findOne({ email }).lean().exec();
    if (existing) {
      return fail('An account with this email already exists', 409);
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });

    const token = await signSessionToken({ sub: String(user._id), email });
    await createSessionCookie(token);

    return NextResponse.json(
      { success: true, data: { user: serializeUser(user) } },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
