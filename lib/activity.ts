import { connectDB } from './db';
import { Activity, type ActivityType } from '@/models';

/**
 * Record an activity entry for a user. Fails silently on error so the
 * primary operation is never blocked by activity logging.
 */
export async function logActivity(
  userId: string,
  type: ActivityType,
  message: string,
  entityId?: string | null
): Promise<void> {
  try {
    await connectDB();
    await Activity.create({
      userId,
      type,
      message,
      entityId: entityId ?? null
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
}
