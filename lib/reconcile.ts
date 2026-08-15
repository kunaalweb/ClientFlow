import { connectDB } from './db';
import { Invoice } from '@/models';

/**
 * Promote any SENT invoices that are past their due date to OVERDUE.
 * Should be called before listing invoices or computing invoice stats.
 */
export async function reconcileOverdue(userId: string): Promise<void> {
  try {
    await connectDB();
    await Invoice.updateMany(
      {
        userId,
        status: 'SENT',
        dueDate: { $ne: null, $lt: new Date() }
      },
      { $set: { status: 'OVERDUE' } }
    );
  } catch (error) {
    console.error('Failed to reconcile overdue invoices:', error);
  }
}
