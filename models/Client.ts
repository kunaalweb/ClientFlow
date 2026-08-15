import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const CLIENT_STATUSES = ['ACTIVE', 'ON_HOLD', 'INACTIVE'] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];

const ClientSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    company: { type: String, trim: true, default: '' },
    status: { type: String, enum: CLIENT_STATUSES, default: 'ACTIVE' },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

ClientSchema.index({ userId: 1, name: 1 });

export type ClientType = InferSchemaType<typeof ClientSchema>;

export const Client = (mongoose.models.Client as mongoose.Model<ClientType>) || mongoose.model<ClientType>('Client', ClientSchema);
