import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const DocumentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    name: { type: String, required: true, trim: true },
    fileUrl: { type: String, required: true },
    fileType: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    storageKey: { type: String, default: null }
  },
  { timestamps: true }
);

export type DocumentType = InferSchemaType<typeof DocumentSchema>;

export const Document = (mongoose.models.Document as mongoose.Model<DocumentType>) || mongoose.model<DocumentType>('Document', DocumentSchema);
