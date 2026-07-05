

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  userId: string;
  appName: string;
  windowTitle: string;
  category: string | null;
  startTime: string;
  endTime: string | null;
  duration: number;
  createdAt: string;
}

export interface Goal {
  id: string;
  userId: string;
  goalType: string;
  targetApp: string | null;
  category: string | null;
  targetValue: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  progress?: number;
}

export interface Report {
  id: string;
  userId: string;
  reportType: 'daily' | 'weekly' | 'monthly';
  reportText: string;
  reportData: ReportData | null;
  date: string;
  createdAt: string;
}

export interface ReportData {
  totalHours: number;
  productivePercentage: number;
  topCategory: string;
  highlights: string[];
  suggestions: string[];
  categoryBreakdown?: { name: string; minutes: number }[];
  trendData?: { label: string; minutes: number }[];
  appBreakdown?: { name: string; category: string; minutes: number }[];
}

export interface ProductivityScore {
  id: string;
  userId: string;
  score: number;
  date: string;
  breakdown: Record<string, unknown> | null;
  createdAt: string;
}

export interface CategoryRule {
  id: string;
  pattern: string;
  category: string;
  source: string;
  createdAt: string;
}

export interface UserCategoryWeight {
  id: string;
  userId: string | null;
  category: string;
  weight: number;
  createdAt: string;
  updatedAt: string;
}
export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface AuthTokens {
  accessToken: string;
  user: User;
}
