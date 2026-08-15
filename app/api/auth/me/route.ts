import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/http';
import { fail } from '@/lib/http';

export async function GET(): Promise<NextResponse> {
  const { user, error } = await requireAuth();
  if (error) return error;
  return NextResponse.json({ success: true, data: { user } });
}
