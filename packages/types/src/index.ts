export type UserRole = "ADMIN" | "QA_LEAD" | "QA_ENGINEER" | "DEVELOPER" | "VIEWER";
export type BugSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type BugStatus = "NEW" | "TRIAGED" | "ASSIGNED" | "IN_PROGRESS" | "FIXED" | "QA_VERIFICATION" | "VERIFIED" | "CLOSED" | "REOPENED" | "REJECTED";
export type ReadinessStatus = "READY" | "AT_RISK" | "BLOCKED";

export interface ReadinessFactor { key: string; label: string; weight: number; score: number; detail: string; }
export interface ReadinessSummary { score: number; status: ReadinessStatus; factors: ReadinessFactor[]; blockers: string[]; }
