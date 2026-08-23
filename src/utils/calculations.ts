import {
  Post,
  Promoter,
  SalaryPayment,
  MonthSalaryLedger,
  MetricSummary,
  PromoterPerformanceMetrics,
  PromoterLedgerResult,
  PaymentAllocationItem,
} from '../types';

/**
 * Calculates Deal End Date from Deal Start Date and Deal Months count
 * Example: 2026-06-01 + 6 months -> 2026-11-30
 */
export function calculateDealEndDate(startDateStr: string, monthsCount: number): string {
  if (!startDateStr || isNaN(monthsCount) || monthsCount <= 0) return '';
  const date = new Date(startDateStr);
  if (isNaN(date.getTime())) return '';
  
  // Add months
  date.setMonth(date.getMonth() + Number(monthsCount));
  // Set to 1 day before the next month's start if starting on 1st, or direct month add
  date.setDate(date.getDate() - 1);
  
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Get current system month key in YYYY-MM format
 */
export function getCurrentMonthKey(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

/**
 * Formats a currency amount with symbol (defaults to ₹ INR)
 */
export function formatCurrency(amount: number, symbol: string = '₹'): string {
  if (amount === undefined || amount === null || isNaN(amount)) return `${symbol}0`;
  return `${symbol}${Number(amount).toLocaleString('en-IN')}`;
}

/**
 * Format a number with commas
 */
export function formatNumber(num: number): string {
  if (num === undefined || num === null || isNaN(num)) return '0';
  return Number(num).toLocaleString('en-IN');
}

/**
 * Get readable month name from YYYY-MM
 * e.g. "2026-06" -> "June 2026"
 */
export function formatMonthKey(monthKey: string): string {
  if (!monthKey || !monthKey.includes('-')) return monthKey;
  const [year, month] = monthKey.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Get short month name from YYYY-MM
 * e.g. "2026-06" -> "June"
 */
export function formatShortMonth(monthKey: string): string {
  if (!monthKey || !monthKey.includes('-')) return monthKey;
  const [year, month] = monthKey.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short' });
}

/**
 * Format contract duration display
 * e.g. "June → November (6 Months)"
 */
export function formatDealPeriodDisplay(dealStartDate: string, dealMonths: number): string {
  if (!dealStartDate || !dealMonths) return 'N/A';
  const monthKeys = getDealMonthKeys(dealStartDate, dealMonths);
  if (monthKeys.length === 0) return 'N/A';
  
  const startMonth = formatShortMonth(monthKeys[0]);
  const endMonth = formatShortMonth(monthKeys[monthKeys.length - 1]);
  return `${startMonth} → ${endMonth} (${dealMonths} ${dealMonths === 1 ? 'Month' : 'Months'})`;
}

/**
 * Generate month keys from a start date for N months
 */
export function getDealMonthKeys(dealStartDate: string, dealMonths: number): string[] {
  if (!dealStartDate || dealMonths <= 0) return [];
  const start = new Date(dealStartDate);
  if (isNaN(start.getTime())) return [];
  
  const monthKeys: string[] = [];
  const startYear = start.getFullYear();
  const startMonth = start.getMonth(); // 0-indexed

  for (let i = 0; i < dealMonths; i++) {
    const curDate = new Date(startYear, startMonth + i, 1);
    const yyyy = curDate.getFullYear();
    const mm = String(curDate.getMonth() + 1).padStart(2, '0');
    monthKeys.push(`${yyyy}-${mm}`);
  }
  return monthKeys;
}

/**
 * Calculate dynamic performance statistics for a collection of posts
 */
export function calculatePerformanceMetrics(posts: Post[]): PromoterPerformanceMetrics {
  const totalPosts = posts.length;
  
  const createMetricSummary = (extractor: (p: Post) => number): MetricSummary => {
    if (totalPosts === 0) {
      return { total: 0, average: 0, highest: 0 };
    }
    const values = posts.map(p => Number(extractor(p)) || 0);
    const total = values.reduce((sum, v) => sum + v, 0);
    const highest = Math.max(...values, 0);
    const average = Math.round((total / totalPosts) * 10) / 10;
    return { total, average, highest };
  };

  return {
    totalPosts,
    likes: createMetricSummary(p => p.likes),
    retweets: createMetricSummary(p => p.retweets),
    comments: createMetricSummary(p => p.comments),
    impressions: createMetricSummary(p => p.impressions),
    linkClicks: createMetricSummary(p => p.linkClicks),
  };
}

/**
 * Chronological Salary Payment Allocation Ledger Engine
 * 
 * CORE RULES:
 * 1. Deal Period is strictly for displaying contract duration (e.g. June → Nov (6 Months)).
 * 2. Deal Period must NEVER be multiplied by Monthly Salary to calculate pending salary.
 * 3. Each calendar month has its own separate monthly salary dues.
 * 4. Only months that have started (<= current calendar month) are counted in current salary due and pending calculations.
 * 5. Payment Allocation is strictly FIFO: Oldest Pending Salary -> Current Month Salary -> Future Month Salary.
 * 6. When a payment is added/edited/deleted, the full ledger is recomputed chronologically from the earliest month.
 */
export function calculatePromoterLedger(
  promoter: Promoter,
  payments: SalaryPayment[],
  referenceMonthKey?: string
): PromoterLedgerResult {
  const monthKeys = getDealMonthKeys(promoter.dealStartDate, promoter.dealMonths || 1);
  const monthlySalary = Number(promoter.salary) || 0;
  const currentMonthKey = referenceMonthKey || getCurrentMonthKey();

  // Initialize chronological month ledgers
  const ledgers: MonthSalaryLedger[] = monthKeys.map(monthKey => {
    const isStarted = monthKey <= currentMonthKey;
    const isCurrentMonth = monthKey === currentMonthKey;
    const isFutureMonth = monthKey > currentMonthKey;

    return {
      ledgerId: `${promoter.promoterId}_${monthKey}`,
      promoterId: promoter.promoterId,
      promoterName: promoter.name,
      monthKey,
      monthDisplay: formatMonthKey(monthKey),
      salaryAmount: monthlySalary,
      paidAmount: 0,
      pendingAmount: monthlySalary,
      status: isFutureMonth ? 'upcoming' : 'pending',
      isStarted,
      isCurrentMonth,
      isFutureMonth,
      allocatedPayments: [],
    };
  });

  // Sort payments strictly chronologically ascending (earliest payment first)
  const sortedPayments = [...payments]
    .filter(p => p.promoterId === promoter.promoterId)
    .sort((a, b) => {
      const dateDiff = new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime();
      if (dateDiff !== 0) return dateDiff;
      return (a.createdAt || a.paymentId).localeCompare(b.createdAt || b.paymentId);
    });

  // Payment allocation map (paymentId -> allocated month breakdowns)
  const paymentAllocations = new Map<string, PaymentAllocationItem[]>();

  // Allocate each payment to the oldest unpaid month first
  for (const payment of sortedPayments) {
    let unallocatedAmount = Number(payment.amount) || 0;
    const allocBreakdown: PaymentAllocationItem[] = [];

    // Loop through chronological months (oldest first)
    for (const ledger of ledgers) {
      if (unallocatedAmount <= 0) break;

      const remainingInMonth = Math.max(0, ledger.salaryAmount - ledger.paidAmount);
      if (remainingInMonth > 0) {
        const allocated = Math.min(unallocatedAmount, remainingInMonth);
        ledger.paidAmount += allocated;
        ledger.pendingAmount = Math.max(0, ledger.salaryAmount - ledger.paidAmount);
        
        ledger.allocatedPayments.push({
          paymentId: payment.paymentId,
          date: payment.paymentDate,
          amount: allocated,
          referenceId: payment.referenceId,
          remarks: payment.remarks,
        });

        allocBreakdown.push({
          monthKey: ledger.monthKey,
          monthDisplay: ledger.monthDisplay,
          amount: allocated,
        });

        unallocatedAmount -= allocated;
      }
    }

    // If there is surplus beyond all contract months, allocate to the final contract month
    if (unallocatedAmount > 0 && ledgers.length > 0) {
      const lastLedger = ledgers[ledgers.length - 1];
      lastLedger.paidAmount += unallocatedAmount;
      lastLedger.pendingAmount = Math.max(0, lastLedger.salaryAmount - lastLedger.paidAmount);
      lastLedger.allocatedPayments.push({
        paymentId: payment.paymentId,
        date: payment.paymentDate,
        amount: unallocatedAmount,
        referenceId: payment.referenceId,
        remarks: payment.remarks,
      });

      allocBreakdown.push({
        monthKey: lastLedger.monthKey,
        monthDisplay: lastLedger.monthDisplay,
        amount: unallocatedAmount,
      });

      unallocatedAmount = 0;
    }

    paymentAllocations.set(payment.paymentId, allocBreakdown);
  }

  // Update status for each month based on actual paid amounts
  for (const ledger of ledgers) {
    if (ledger.paidAmount >= ledger.salaryAmount) {
      ledger.status = 'paid';
    } else if (ledger.paidAmount > 0) {
      ledger.status = 'partially_paid';
    } else if (ledger.isFutureMonth) {
      ledger.status = 'upcoming';
    } else {
      ledger.status = 'pending';
    }
  }

  // Calculate totals strictly according to the Monthly Salary rule:
  // - Started months only for current dues and current pending
  const startedLedgers = ledgers.filter(l => l.isStarted);
  const startedMonthsCount = startedLedgers.length;
  const currentDueSalary = startedLedgers.reduce((sum, l) => sum + l.salaryAmount, 0);
  const currentPending = startedLedgers.reduce((sum, l) => sum + l.pendingAmount, 0);
  const totalPaid = sortedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  // Contract totals (for whole deal period view)
  const totalContractSalary = ledgers.reduce((sum, l) => sum + l.salaryAmount, 0);
  const totalContractPending = ledgers.reduce((sum, l) => sum + l.pendingAmount, 0);

  return {
    ledgers,
    paymentAllocations,
    currentDueSalary,
    currentPending,
    totalPaid,
    totalSalary: currentDueSalary, // Standard totalSalary represents current due
    totalContractSalary,
    totalContractPending,
    startedMonthsCount,
    totalDealMonths: ledgers.length,
  };
}

/**
 * Returns formatted payment allocation string
 * e.g. "June 2026: ₹25,000, July 2026: ₹25,000"
 */
export function formatPaymentAllocations(
  allocations: PaymentAllocationItem[] | undefined
): string {
  if (!allocations || allocations.length === 0) return 'Unallocated';
  return allocations
    .map(a => `${a.monthDisplay}: ${formatCurrency(a.amount)}`)
    .join(', ');
}

/**
 * Calculates remaining days/months in a deal
 */
export function calculateDealProgress(dealStartDate: string, dealEndDate: string): {
  totalDays: number;
  daysPassed: number;
  daysRemaining: number;
  percentage: number;
  isExpired: boolean;
  statusText: string;
} {
  const start = new Date(dealStartDate).getTime();
  const end = new Date(dealEndDate).getTime();
  const now = new Date().getTime();

  if (isNaN(start) || isNaN(end) || end <= start) {
    return {
      totalDays: 0,
      daysPassed: 0,
      daysRemaining: 0,
      percentage: 0,
      isExpired: false,
      statusText: 'No Deal Info',
    };
  }

  const oneDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(1, Math.round((end - start) / oneDay));
  
  if (now < start) {
    const daysUntilStart = Math.round((start - now) / oneDay);
    return {
      totalDays,
      daysPassed: 0,
      daysRemaining: totalDays,
      percentage: 0,
      isExpired: false,
      statusText: `Starts in ${daysUntilStart} days`,
    };
  }

  if (now > end) {
    const daysExpired = Math.round((now - end) / oneDay);
    return {
      totalDays,
      daysPassed: totalDays,
      daysRemaining: 0,
      percentage: 100,
      isExpired: true,
      statusText: `Deal ended ${daysExpired} days ago`,
    };
  }

  const daysPassed = Math.round((now - start) / oneDay);
  const daysRemaining = Math.max(0, Math.round((end - now) / oneDay));
  const percentage = Math.min(100, Math.max(0, Math.round((daysPassed / totalDays) * 100)));

  return {
    totalDays,
    daysPassed,
    daysRemaining,
    percentage,
    isExpired: false,
    statusText: `${daysRemaining} days remaining (${percentage}% completed)`,
  };
}
