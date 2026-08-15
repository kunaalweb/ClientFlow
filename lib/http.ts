import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { connectDB } from './db';
import { getCurrentUser } from './auth';

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

export function created<T>(data: T): NextResponse {
  return ok(data, 201);
}

export function fail(message: string, status = 400, details?: unknown): NextResponse {
  return NextResponse.json({ success: false, error: message, details }, { status });
}

export function handleError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    const message = error.issues[0]?.message ?? 'Invalid input';
    return fail(message, 400, error.issues);
  }
  console.error('API error:', error);
  return fail('Something went wrong. Please try again.', 500);
}

export interface AuthedUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

export type AuthedResult = { user: AuthedUser; error: null } | { user: null; error: NextResponse };

/**
 * Ensures a request is authenticated and returns the user, otherwise
 * returns a 401 response.
 */
export async function requireAuth(): Promise<AuthedResult> {
  await connectDB();
  const user = await getCurrentUser();
  if (!user) {
    return { user: null, error: fail('Authentication required', 401) };
  }
  return { user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar }, error: null };
}
