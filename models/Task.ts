import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'COMPLETED'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

const TaskSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: TASK_STATUSES, default: 'TODO' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'MEDIUM' },
    dueDate: { type: Date, default: null }
  },
  { timestamps: true }
);

export type TaskType = InferSchemaType<typeof TaskSchema>;

export const Task = (mongoose.models.Task as mongoose.Model<TaskType>) || mongoose.model<TaskType>('Task', TaskSchema);
