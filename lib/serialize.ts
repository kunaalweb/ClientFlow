import type {
  ClientType as ClientDoc,
  ProjectType as ProjectDoc,
  TaskType as TaskDoc,
  InvoiceType as InvoiceDoc,
  DocumentType as DocumentDoc,
  ActivityTypeDoc as ActivityDoc
} from '@/models';

export function serializeClient(doc: unknown): Record<string, unknown> {
  const d = doc as ClientDoc & { _id: unknown; createdAt?: unknown; updatedAt?: unknown };
  return {
    id: String(d._id),
    name: d.name,
    email: d.email ?? '',
    phone: d.phone ?? '',
    company: d.company ?? '',
    status: d.status,
    notes: d.notes ?? '',
    createdAt: d.createdAt,
    updatedAt: d.updatedAt
  };
}

export function serializeProject(doc: unknown, extra?: Record<string, unknown>): Record<string, unknown> {
  const d = doc as ProjectDoc & { _id: unknown; createdAt?: unknown; updatedAt?: unknown };
  return {
    id: String(d._id),
    clientId: String(d.clientId),
    name: d.name,
    description: d.description ?? '',
    status: d.status,
    progress: d.progress ?? 0,
    startDate: d.startDate ?? null,
    dueDate: d.dueDate ?? null,
    budget: d.budget ?? 0,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    ...extra
  };
}

export function serializeTask(doc: unknown): Record<string, unknown> {
  const d = doc as TaskDoc & { _id: unknown; createdAt?: unknown; updatedAt?: unknown };
  return {
    id: String(d._id),
    projectId: String(d.projectId),
    title: d.title,
    description: d.description ?? '',
    status: d.status,
    priority: d.priority,
    dueDate: d.dueDate ?? null,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt
  };
}

export function serializeInvoice(doc: unknown, extra?: Record<string, unknown>): Record<string, unknown> {
  const d = doc as InvoiceDoc & { _id: unknown; createdAt?: unknown; updatedAt?: unknown };
  return {
    id: String(d._id),
    clientId: String(d.clientId),
    projectId: String(d.projectId),
    invoiceNumber: d.invoiceNumber,
    description: d.description ?? '',
    amount: d.amount,
    currency: d.currency ?? 'INR',
    status: d.status,
    issueDate: d.issueDate ?? null,
    dueDate: d.dueDate ?? null,
    paidAt: d.paidAt ?? null,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    ...extra
  };
}

export function serializeDocument(doc: unknown, extra?: Record<string, unknown>): Record<string, unknown> {
  const d = doc as DocumentDoc & { _id: unknown; createdAt?: unknown };
  return {
    id: String(d._id),
    clientId: d.clientId ? String(d.clientId) : null,
    projectId: d.projectId ? String(d.projectId) : null,
    name: d.name,
    fileUrl: d.fileUrl,
    fileType: d.fileType ?? '',
    fileSize: d.fileSize ?? 0,
    createdAt: d.createdAt,
    ...extra
  };
}

export function serializeActivity(doc: unknown): Record<string, unknown> {
  const d = doc as ActivityDoc & { _id: unknown; createdAt?: unknown };
  return {
    id: String(d._id),
    type: d.type,
    message: d.message,
    entityId: d.entityId ? String(d.entityId) : null,
    createdAt: d.createdAt
  };
}
