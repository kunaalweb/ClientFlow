import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const ACTIVITY_TYPES = [
  'CLIENT_CREATED',
  'CLIENT_UPDATED',
  'CLIENT_DELETED',
  'PROJECT_CREATED',
  'PROJECT_UPDATED',
  'PROJECT_COMPLETED',
  'PROJECT_DELETED',
  'TASK_CREATED',
  'TASK_UPDATED',
  'TASK_COMPLETED',
  'TASK_DELETED',
  'INVOICE_CREATED',
  'INVOICE_UPDATED',
  'INVOICE_PAID',
  'INVOICE_DELETED',
  'DOCUMENT_UPLOADED',
  'DOCUMENT_DELETED',
  'USER_UPDATED'
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

const ActivitySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    message: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId, default: null }
  },
  { timestamps: true }
);

ActivitySchema.index({ userId: 1, createdAt: -1 });

export type ActivityTypeDoc = InferSchemaType<typeof ActivitySchema>;

export const Activity = (mongoose.models.Activity as mongoose.Model<ActivityTypeDoc>) || mongoose.model<ActivityTypeDoc>('Activity', ActivitySchema);
