// Admin action audit trail (src/pages/activity-logs.tsx). Mirrors
// models/AdminActionLog.js in the backend.
export interface ActivityLog {
  _id: string;
  admin: {
    id?: string;
    mobile?: string;
    name?: string;
    isSuperAdmin?: boolean;
  };
  project_code?: string;
  method: string;
  path: string;
  statusCode: number;
  body?: string;
  ip?: string;
  createdAt: string;
}
