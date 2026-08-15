const mongoose = require('mongoose');

// CLIENT SCHEMA
const ClientSchema = new mongoose.Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    businessName: { type: String, required: true },
    phone: { type: String, required: true },
    note: String,
    createdAt: { type: Date, default: Date.now }
});

// PROJECT SCHEMA
const MilestoneSchema = new mongoose.Schema({
    label: { type: String, required: true },
    percentage: { type: Number, default: 0 },
    isDone: { type: Boolean, default: false }
});

const ProjectSchema = new mongoose.Schema({
    name: { type: String, required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    status: { type: String, enum: ['Active', 'In Review', 'Completed', 'On Hold'], default: 'Active' },
    startDate: Date,
    deadline: Date,
    totalValue: { type: Number, required: true },
    amountPaid: { type: Number, default: 0 },
    milestones: [MilestoneSchema],
    createdAt: { type: Date, default: Date.now }
});

// INVOICE SCHEMA
const InvoiceSchema = new mongoose.Schema({
    invoiceNumber: { type: String, required: true, unique: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ['Paid', 'Pending', 'Overdue'], default: 'Pending' },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    createdAt: { type: Date, default: Date.now }
});

// FILE SCHEMA
const FileSchema = new mongoose.Schema({
    name: { type: String, required: true },
    size: String, // e.g., "24.5 MB"
    mimeType: String,
    s3Url: { type: String, required: true }, // URL of the uploaded file storage
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    uploadedAt: { type: Date, default: Date.now }
});

module.exports = {
    Client: mongoose.model('Client', ClientSchema),
    Project: mongoose.model('Project', ProjectSchema),
    Invoice: mongoose.model('Invoice', InvoiceSchema),
    File: mongoose.model('File', FileSchema)
};