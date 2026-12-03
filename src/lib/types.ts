export type Builder =
  | "Lovable"
  | "Bolt"
  | "v0"
  | "Cursor"
  | "Emergent"
  | "Other";

export type HostingPlatform =
  | "Vercel"
  | "Netlify"
  | "GitHub Pages"
  | "Other"
  | "Unknown";

export type AccessMethod = "URL" | "GitHub" | "ZIP";

export type ProjectStatus =
  | "submitted"
  | "awaiting_code_access"
  | "repair_in_progress"
  | "awaiting_approval"
  | "completed";

export type IssueType =
  | "layout"
  | "auth"
  | "forms"
  | "payments"
  | "mobile"
  | "performance"
  | "other";

export type Priority = "standard" | "urgent";

export type PlanTier = "diagnosis" | "guided_repair" | "retainer";

export type TimelineKind =
  | "submitted"
  | "diagnosis"
  | "access"
  | "repair"
  | "update"
  | "approval"
  | "complete";

export type UserRole = "founder" | "admin";

export interface AttachmentItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}

export interface TimelineEntry {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  kind: TimelineKind;
  authorRole?: "founder" | "engineer" | "system";
}

export interface Project {
  id: string;
  userId?: string;
  name: string;
  builder: Builder;
  hosting: HostingPlatform;
  url: string;
  status: ProjectStatus;
  submittedAt: string;
  issueDescription: string;
  issueTypes: IssueType[];
  attachments: string[];
  attachmentItems?: AttachmentItem[];
  accessMethod: AccessMethod;
  repoUrl?: string;
  zipName?: string;
  zipFileId?: string;
  plan: PlanTier;
  priority: Priority;
  diagnosisReport?: string;
  changesSummary?: string;
  previewUrl?: string;
  timeline: TimelineEntry[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  company: string;
  role: UserRole;
  plan: PlanTier;
  avatarUrl?: string;
  notifications: NotificationPreferences;
}

export interface NotificationPreferences {
  statusUpdate: boolean;
  approvalNeeded: boolean;
  repairComplete: boolean;
}

export type InvoiceStatus = "Paid" | "Pending";

export interface Invoice {
  id: string;
  userId?: string;
  projectId?: string | null;
  date: string;
  description: string;
  amount: number;
  status: InvoiceStatus;
  paidAt?: string | null;
}

export interface Plan {
  tier: PlanTier;
  name: string;
  price: number;
  cadence: string;
  summary: string;
  features: string[];
}

export type TicketPriority = "low" | "normal" | "high";
export type TicketStatus = "Open" | "Resolved";

export interface TicketMessage {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId?: string;
  projectId?: string | null;
  projectName?: string | null;
  subject: string;
  message: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  messages?: TicketMessage[];
}

export interface CreateProjectInput {
  name: string;
  url: string;
  builder: Builder;
  hosting: HostingPlatform;
  accessMethod: AccessMethod;
  repoUrl?: string;
  zipName?: string;
  issueTypes: IssueType[];
  issueDescription: string;
  attachments: string[];
  priority: Priority;
  plan: PlanTier;
}

export const BUILDERS: Builder[] = [
  "Lovable",
  "Bolt",
  "v0",
  "Cursor",
  "Emergent",
  "Other",
];

export const HOSTING_PLATFORMS: HostingPlatform[] = [
  "Vercel",
  "Netlify",
  "GitHub Pages",
  "Other",
  "Unknown",
];

export const ISSUE_TYPES: { value: IssueType; label: string }[] = [
  { value: "layout", label: "Layout broken" },
  { value: "auth", label: "Auth not working" },
  { value: "forms", label: "Forms failing" },
  { value: "payments", label: "Payments broken" },
  { value: "mobile", label: "Mobile display" },
  { value: "performance", label: "Performance" },
  { value: "other", label: "Other" },
];

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  submitted: "Submitted",
  awaiting_code_access: "Awaiting Code Access",
  repair_in_progress: "Repair In Progress",
  awaiting_approval: "Awaiting Your Approval",
  completed: "Completed",
};

export const PLAN_LABELS: Record<PlanTier, string> = {
  diagnosis: "Diagnosis",
  guided_repair: "Guided Repair",
  retainer: "Done-with-you Retainer",
};
