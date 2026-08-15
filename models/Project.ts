import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const PROJECT_STATUSES = ['ACTIVE', 'IN_REVIEW', 'COMPLETED', 'ON_HOLD'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

const ProjectSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: PROJECT_STATUSES, default: 'ACTIVE' },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    budget: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

ProjectSchema.index({ userId: 1, status: 1 });
ProjectSchema.index({ clientId: 1 });

export type ProjectType = InferSchemaType<typeof ProjectSchema>;

export const Project = (mongoose.models.Project as mongoose.Model<ProjectType>) || mongoose.model<ProjectType>('Project', ProjectSchema);
