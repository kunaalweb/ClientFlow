export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  createdAt: string;
}

export type ClientStatus = 'ACTIVE' | 'ON_HOLD' | 'INACTIVE';

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: ClientStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectStatus = 'ACTIVE' | 'IN_REVIEW' | 'COMPLETED' | 'ON_HOLD';

export interface Project {
  id: string;
  clientId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  startDate: string | null;
  dueDate: string | null;
  budget: number;
  createdAt: string;
  updatedAt: string;
  client?: Pick<Client, 'id' | 'name' | 'company' | 'email'> | null;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export interface Invoice {
  id: string;
  clientId: string;
  projectId: string;
  invoiceNumber: string;
  description: string;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  issueDate: string | null;
  dueDate: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  client?: Pick<Client, 'id' | 'name' | 'company'> & { email?: string } | null;
  project?: Pick<Project, 'id' | 'name'> & { status?: ProjectStatus; progress?: number } | null;
}

export interface AppDocument {
  id: string;
  clientId: string | null;
  projectId: string | null;
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
  client?: Pick<Client, 'id' | 'name'> | null;
  project?: Pick<Project, 'id' | 'name'> | null;
}

export type ActivityType =
  | 'CLIENT_CREATED'
  | 'CLIENT_UPDATED'
  | 'CLIENT_DELETED'
  | 'PROJECT_CREATED'
  | 'PROJECT_UPDATED'
  | 'PROJECT_COMPLETED'
  | 'PROJECT_DELETED'
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'TASK_COMPLETED'
  | 'TASK_DELETED'
  | 'INVOICE_CREATED'
  | 'INVOICE_UPDATED'
  | 'INVOICE_PAID'
  | 'INVOICE_DELETED'
  | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_DELETED'
  | 'USER_UPDATED';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  message: string;
  entityId: string | null;
  createdAt: string;
}

export interface DashboardStats {
  totalClients: number;
  totalProjects: number;
  activeProjects: number;
  pendingInvoices: number;
  overdueInvoices: number;
  revenue: number;
  overdueAmount: number;
  totalInvoiced: number;
}

export interface DashboardData {
  user: User;
  stats: DashboardStats;
  recentActivity: ActivityItem[];
  recentInvoices: Invoice[];
  activeProjects: Project[];
  greeting: string;
  firstName: string;
}
