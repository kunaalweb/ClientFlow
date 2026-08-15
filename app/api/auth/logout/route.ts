import { NextResponse } from 'next/server';
import { destroySessionCookie } from '@/lib/auth';
import { ok } from '@/lib/http';

export async function POST(): Promise<NextResponse> {
  await destroySessionCookie();
  return ok({ message: 'Logged out' });
}
