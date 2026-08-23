export type UserRole = 'admin' | 'staff';

export interface UserPermissions {
  canManagePromoters: boolean; // Add, edit, delete promoters
  canManagePosts: boolean;     // Add, edit, delete posts
  canManagePayments: boolean;  // Record, edit, delete payments
  canViewReports: boolean;     // Access performance and salary reports
  canExportData: boolean;      // PDF / Excel exports
  canManageSettings: boolean;  // Agency settings & staff accounts
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: UserPermissions;
  avatarUrl?: string;
  createdAt: string;
  updatedAt?: string;
}

export type PromoterStatus = 'active' | 'inactive';

export interface Promoter {
  promoterId: string;
  name: string;
  twitterLink: string;
  telegramLink: string;
  twitterFollowers: number;
  telegramFollowers: number;
  joiningDate: string; // YYYY-MM-DD
  salary: number; // Monthly salary in INR or selected currency
  dealStartDate: string; // YYYY-MM-DD
  dealMonths: number; // number of months
  dealEndDate: string; // YYYY-MM-DD (calculated automatically)
  status: PromoterStatus;
  remarks?: string;
  avatarColor?: string;
  createdAt: string;
  updatedAt: string;
}

export type PostPlatform = 'twitter' | 'telegram';

export interface Post {
  postId: string;
  promoterId: string;
  promoterName?: string;
  postDate: string; // YYYY-MM-DD
  platform: PostPlatform;
  postLink: string;
  likes: number;
  retweets: number;
  comments: number;
  impressions: number;
  linkClicks: number;
  updateDate: string; // YYYY-MM-DD
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'bank_transfer' | 'upi' | 'cash' | 'crypto' | 'cheque' | 'other';

export interface SalaryPayment {
  paymentId: string;
  promoterId: string;
  promoterName?: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  paymentMethod: PaymentMethod;
  referenceId: string;
  remarks?: string;
  allocatedMonthsSummary?: string; // e.g. "June 2026: ₹25,000, July 2026: ₹25,000"
  createdAt: string;
  updatedAt?: string;
}

export type LedgerPaymentStatus = 'paid' | 'partially_paid' | 'pending' | 'upcoming';

export interface PaymentAllocationItem {
  monthKey: string;
  monthDisplay: string;
  amount: number;
}

export interface MonthSalaryLedger {
  ledgerId: string;
  promoterId: string;
  promoterName: string;
  monthKey: string; // e.g. "2026-06"
  monthDisplay: string; // e.g. "June 2026"
  salaryAmount: number;
  paidAmount: number;
  pendingAmount: number;
  status: LedgerPaymentStatus;
  isStarted: boolean; // whether calendar month has started (<= current month)
  isCurrentMonth: boolean;
  isFutureMonth: boolean;
  allocatedPayments: {
    paymentId: string;
    date: string;
    amount: number;
    referenceId: string;
    remarks?: string;
  }[];
}

export interface PromoterLedgerResult {
  ledgers: MonthSalaryLedger[];
  paymentAllocations: Map<string, PaymentAllocationItem[]>;
  currentDueSalary: number; // Sum of salary for started contract months only
  currentPending: number;   // Sum of pending amounts for started contract months only
  totalPaid: number;        // Sum of all payments made to this promoter
  totalSalary: number;      // Current due salary for started contract months
  totalContractSalary: number; // Total for all contract months (contract display only)
  totalContractPending: number;
  startedMonthsCount: number;
  totalDealMonths: number;
}

export interface MetricSummary {
  total: number;
  average: number;
  highest: number;
}

export interface PromoterPerformanceMetrics {
  totalPosts: number;
  likes: MetricSummary;
  retweets: MetricSummary;
  comments: MetricSummary;
  impressions: MetricSummary;
  linkClicks: MetricSummary;
}

export interface AgencySettings {
  agencyName: string;
  tagline: string;
  currencySymbol: string;
  currencyCode: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  theme: 'light' | 'dark' | 'system';
}

export interface GlobalDashboardStats {
  totalPromoters: number;
  activePromoters: number;
  totalPosts: number;
  totalLikes: number;
  totalRetweets: number;
  totalComments: number;
  totalImpressions: number;
  totalLinkClicks: number;
  totalSalaryDue: number;
  totalPaid: number;
  totalPendingPayment: number;
  currentMonthPayments: number;
}
