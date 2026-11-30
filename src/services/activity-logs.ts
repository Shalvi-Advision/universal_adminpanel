import type { PaginatedResponse } from 'src/types/api';
import type { ActivityLog } from 'src/types/activity-log';

import { apiClient } from 'src/utils/api-client';

export interface ActivityLogsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  project_code?: string;
  method?: string;
}

export const getActivityLogs = (
  params: ActivityLogsQueryParams = {}
): Promise<PaginatedResponse<ActivityLog>> => {
  const q = new URLSearchParams();
  if (params.page) q.append('page', String(params.page));
  if (params.limit) q.append('limit', String(params.limit));
  if (params.search) q.append('search', params.search);
  if (params.project_code) q.append('project_code', params.project_code);
  if (params.method) q.append('method', params.method);
  const qs = q.toString();
  return apiClient.get(`/api/admin/activity-logs${qs ? `?${qs}` : ''}`);
};
