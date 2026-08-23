import React, { useState, useMemo } from 'react';
import { Promoter, SalaryPayment, MonthSalaryLedger } from '../../types';
import { calculatePromoterLedger, formatCurrency, formatMonthKey } from '../../utils/calculations';
import { exportMonthlySalaryReportPDF, exportSalaryReportExcel } from '../../utils/export';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  FileSpreadsheet,
  Search,
  FileDown,
  Calendar,
  DollarSign,
  CheckCircle2,
  Clock,
  Filter,
  Check,
  AlertTriangle,
} from 'lucide-react';

interface MonthlySalaryReportViewProps {
  promoters: Promoter[];
  payments: SalaryPayment[];
  onSelectPromoter: (promoterId: string) => void;
}

export const MonthlySalaryReportView: React.FC<MonthlySalaryReportViewProps> = ({
  promoters,
  payments,
  onSelectPromoter,
}) => {
  const { isAdmin, permissions } = useAuth();
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'partially_paid' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Generate all ledgers across all promoters
  const allLedgers = useMemo(() => {
    const list: MonthSalaryLedger[] = [];
    promoters.forEach((promoter) => {
      const { ledgers } = calculatePromoterLedger(promoter, payments);
      list.push(...ledgers);
    });
    return list;
  }, [promoters, payments]);

  // Extract distinct available months
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    allLedgers.forEach((l) => set.add(l.monthKey));
    return Array.from(set).sort().reverse();
  }, [allLedgers]);

  // Filter ledgers
  const filteredLedgers = useMemo(() => {
    return allLedgers.filter((l) => {
      const matchesMonth = selectedMonth === 'all' || l.monthKey === selectedMonth;
      const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
      const matchesSearch = l.promoterName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesMonth && matchesStatus && matchesSearch;
    });
  }, [allLedgers, selectedMonth, statusFilter, searchQuery]);

  // Totals for current selection
  const { totalDue, totalPaid, totalPending } = useMemo(() => {
    let due = 0;
    let paid = 0;
    let pending = 0;

    filteredLedgers.forEach((l) => {
      due += l.salaryAmount;
      paid += l.paidAmount;
      pending += l.pendingAmount;
    });

    return { totalDue: due, totalPaid: paid, totalPending: pending };
  }, [filteredLedgers]);

  const handleExportPDF = () => {
    try {
      const monthTitle = selectedMonth === 'all' ? 'All Months' : formatMonthKey(selectedMonth);
      exportMonthlySalaryReportPDF(filteredLedgers, monthTitle);
      showToast('Exported Monthly Salary Report PDF', 'success');
    } catch (e: any) {
      showToast('Export failed: ' + e.message, 'error');
    }
  };

  const handleExportExcel = () => {
    try {
      exportSalaryReportExcel(filteredLedgers);
      showToast('Exported Monthly Salary Ledger to Excel (.xlsx)', 'success');
    } catch (e: any) {
      showToast('Export failed: ' + e.message, 'error');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 sm:p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Monthly Salary & Ledger Report
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Cross-promoter monthly dues statement with real-time settlement status
              </p>
            </div>
          </div>
        </div>

        {/* Export Buttons */}
        {(isAdmin || permissions.canExportData) && (
          <div className="flex items-center gap-2">
            <button
              id="export-salary-pdf-btn"
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/40 hover:bg-white/70 dark:bg-slate-800/40 dark:hover:bg-slate-700/60 border border-white/60 dark:border-white/10 text-slate-800 dark:text-slate-200 font-semibold text-xs sm:text-sm transition-all"
            >
              <FileDown className="w-4 h-4 text-indigo-500" />
              <span>PDF Report</span>
            </button>
            <button
              id="export-salary-excel-btn"
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-emerald-500/20 transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel (.xlsx)</span>
            </button>
          </div>
        )}
      </div>

      {/* Selected Month Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
            <span>Monthly Dues</span>
            <div className="p-2 rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-300">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {formatCurrency(totalDue)}
          </p>
          <p className="text-xs text-slate-400">{filteredLedgers.length} ledger month records</p>
        </div>

        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <span>Total Paid Amount</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalPaid)}
          </p>
          <p className="text-xs text-slate-400">
            {totalDue ? `${Math.round((totalPaid / totalDue) * 100)}% settled` : '0%'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
            <span>Pending Balance</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {formatCurrency(totalPending)}
          </p>
          <p className="text-xs text-slate-400">Unsettled amount due</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-4 rounded-2xl border border-white/60 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search promoter name..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
          {/* Month Selector */}
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthKey(m)}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 p-1 rounded-xl text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('paid')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'paid'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Paid
            </button>
            <button
              onClick={() => setStatusFilter('partially_paid')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'partially_paid'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Partial
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'pending'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Pending
            </button>
          </div>
        </div>
      </div>

      {/* Monthly Salary Table */}
      {filteredLedgers.length === 0 ? (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-12 text-center shadow-sm">
          <FileSpreadsheet className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No salary records match your filter
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Check the selected month or clear your search terms.
          </p>
        </div>
      ) : (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 uppercase font-bold border-b border-white/40 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3.5">Promoter</th>
                  <th className="px-4 py-3.5">Contract Month</th>
                  <th className="px-4 py-3.5">Monthly Salary Due</th>
                  <th className="px-4 py-3.5">Paid Amount</th>
                  <th className="px-4 py-3.5">Pending Amount</th>
                  <th className="px-4 py-3.5">Payment Status</th>
                  <th className="px-4 py-3.5">Allocations Breakdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium">
                {filteredLedgers.map((ledger) => (
                  <tr
                    key={ledger.ledgerId}
                    className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        onClick={() => onSelectPromoter(ledger.promoterId)}
                        className="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 text-left"
                      >
                        {ledger.promoterName}
                      </button>
                    </td>

                    <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {ledger.monthDisplay}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                      {formatCurrency(ledger.salaryAmount)}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(ledger.paidAmount)}
                    </td>

                    <td className="px-4 py-3.5 font-bold">
                      <span
                        className={
                          ledger.pendingAmount > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-400'
                        }
                      >
                        {formatCurrency(ledger.pendingAmount)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          ledger.status === 'paid'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                            : ledger.status === 'partially_paid'
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20'
                        }`}
                      >
                        {ledger.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      {ledger.allocatedPayments.length === 0 ? (
                        <span className="text-slate-400 text-[11px]">Unpaid</span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          {ledger.allocatedPayments.map((a, i) => (
                            <span key={i} className="text-[11px] text-slate-600 dark:text-slate-400">
                              {formatCurrency(a.amount)} ({a.referenceId})
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xs font-bold border-t border-white/40 dark:border-white/10">
                <tr>
                  <td className="px-4 py-3 text-slate-900 dark:text-white" colSpan={2}>
                    TOTAL FOR SELECTION
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-white">{formatCurrency(totalDue)}</td>
                  <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">{formatCurrency(totalPaid)}</td>
                  <td className="px-4 py-3 text-amber-600 dark:text-amber-400">{formatCurrency(totalPending)}</td>
                  <td className="px-4 py-3" colSpan={2}>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                      {totalPending === 0 ? 'All fully settled' : `${formatCurrency(totalPending)} remaining dues`}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
