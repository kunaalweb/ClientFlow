import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const INVOICE_STATUSES = ['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

const InvoiceSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    status: { type: String, enum: INVOICE_STATUSES, default: 'DRAFT' },
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, default: null },
    paidAt: { type: Date, default: null }
  },
  { timestamps: true }
);

InvoiceSchema.index({ userId: 1, status: 1 });

export type InvoiceType = InferSchemaType<typeof InvoiceSchema>;

export const Invoice = (mongoose.models.Invoice as mongoose.Model<InvoiceType>) || mongoose.model<InvoiceType>('Invoice', InvoiceSchema);
