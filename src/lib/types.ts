/** Domain types for the prototype's generated sample data. All records are fictional. */

export interface Company {
  id: string;
  name: string;
  domain: string;
  industry: string;
  size: string;
  city: string;
  country: string;
  cc: string;
  revenue: string;
  founded: number;
  tech: string[];
  hiring: boolean;
  funding: string | null;
  verifiedDays: number;
}

export interface Person {
  id: string;
  name: string;
  first: string;
  title: string;
  seniority: string;
  dept: string;
  company: string;
  companyId: string;
  domain: string;
  industry: string;
  size: string;
  city: string;
  country: string;
  cc: string;
  email: string;
  phone: string;
  hasPhone: boolean;
  hasWhatsApp: boolean;
  linkedin: string;
  emailStatus: string;
  confidence: number;
  verifiedDays: number;
  source: string;
  changedJob: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  /** `null` = unlimited (owner). `0` = no credits (viewer). */
  cap: number | null;
  used: number;
  last: number;
  status: string;
}

export interface Org {
  id: string;
  name: string;
  owner: string;
  plan: string;
  planId?: string;
  seats: number;
  mrr: number;
  credits: number;
  used30: number;
  country: string;
  cc: string;
  signup: number;
  status: "Active" | "Past due" | "Suspended";
  health: number;
  pay: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  org: string;
  orgId: string;
  role: string;
  last: number;
  mfa: boolean;
  platformAdmin?: boolean;
  status: "Active" | "Locked" | "Suspended";
}

export interface Order {
  id: string;
  org: string;
  kind: string;
  amount: number;
  method: string;
  status: "Paid" | "Failed" | "Refunded" | "Pending";
  ts: number;
  /** Manual-payment orders carry the credits, coupon and plan to fulfil. */
  credits?: number;
  coupon?: string;
  customerEmail?: string;
}

export interface FulfilmentRequest {
  id: string;
  org: string;
  what: string;
  count: number;
  /** Days until due; negative = overdue. */
  due: number;
  status: string;
  owner: string;
  progress: number;
}

export interface Ticket {
  id: string;
  org: string;
  subject: string;
  pri: "Low" | "Medium" | "High" | "Urgent";
  status: "Open" | "Pending" | "Solved";
  age: number;
  tag: string;
  message?: string;
  reply?: string;
}

export interface PrivacyRequest {
  id: string;
  type: string;
  who: string;
  note?: string;
  received: number;
  due: number;
  status: "New" | "In progress" | "Done";
}

export interface DataSource {
  name: string;
  records: number;
  fresh: number;
  accuracy: number;
  status: "Healthy" | "Stale" | "Degraded";
}

export interface AuditEntry {
  who: string;
  what: string;
  when: string;
  icon: string;
  at?: number;
}
