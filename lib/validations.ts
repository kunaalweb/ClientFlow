import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Please enter a valid email address');
const password = z.string().min(8, 'Password must be at least 8 characters');

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email,
  password
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required')
});

export const clientSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email').or(z.literal('')).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  company: z.string().trim().max(120).optional().default(''),
  status: z.enum(['ACTIVE', 'ON_HOLD', 'INACTIVE']).optional().default('ACTIVE'),
  notes: z.string().max(4000).optional().default('')
});

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(160),
  clientId: z.string().min(1, 'Please assign a client'),
  description: z.string().max(4000).optional().default(''),
  status: z.enum(['ACTIVE', 'IN_REVIEW', 'COMPLETED', 'ON_HOLD']).optional().default('ACTIVE'),
  progress: z.coerce.number().min(0).max(100).optional().default(0),
  startDate: z.string().nullable().optional().default(null),
  dueDate: z.string().nullable().optional().default(null),
  budget: z.coerce.number().min(0).optional().default(0)
});

export const projectPatchSchema = projectSchema.partial();

export const taskSchema = z.object({
  projectId: z.string().min(1, 'Project is required'),
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().max(4000).optional().default(''),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional().default('TODO'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
  dueDate: z.string().nullable().optional().default(null)
});

export const taskPatchSchema = taskSchema.partial();

export const invoiceSchema = z.object({
  clientId: z.string().min(1, 'Please select a client'),
  projectId: z.string().min(1, 'Please select a project'),
  description: z.string().max(1000).optional().default(''),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  currency: z.string().trim().length(3).optional().default('INR'),
  status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED']).optional().default('DRAFT'),
  issueDate: z.string().nullable().optional().default(null),
  dueDate: z.string().nullable().optional().default(null)
});

export const invoicePatchSchema = invoiceSchema.partial();

export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: password
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword']
  });

export const documentSchema = z.object({
  projectId: z.string().nullable().optional().default(null),
  clientId: z.string().nullable().optional().default(null),
  name: z.string().trim().min(1, 'File name is required').max(200)
});

export type ClientInput = z.infer<typeof clientSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type InvoiceInput = z.infer<typeof invoiceSchema>;
