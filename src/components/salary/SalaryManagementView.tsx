import React, { useState, useMemo } from 'react';
import { SalaryPayment, Promoter } from '../../types';
import { formatCurrency, calculatePromoterLedger } from '../../utils/calculations';
import { useAuth } from '../../context/AuthContext';
import {
  CreditCard,
  Plus,
  Search,
  DollarSign,
  CheckCircle2,
  Clock,
  Calendar,
  Edit2,
  Trash2,
  Filter,
  User,
  Hash,
  ArrowUpRight,
} from 'lucide-react';

interface SalaryManagementViewProps {
  payments: SalaryPayment[];
  promoters: Promoter[];
  onOpenAddPayment: () => void;
  onOpenEditPayment: (payment: SalaryPayment) => void;
  onDeletePayment: (paymentId: string) => void;
  onSelectPromoter: (promoterId: string) => void;
  onNavigateToMonthlyLedger: () => void;
}

export const SalaryManagementView: React.FC<SalaryManagementViewProps> = ({
  payments,
  promoters,
  onOpenAddPayment,
  onOpenEditPayment,
  onDeletePayment,
  onSelectPromoter,
  onNavigateToMonthlyLedger,
}) => {
  const { isAdmin, permissions } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPromoterFilter, setSelectedPromoterFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');

  // Overall Financial Totals (for elapsed contract months)
  const { totalContractSalary, totalPaidAll, totalPendingAll } = useMemo(() => {
    let salary = 0;
    let paid = 0;
    let pending = 0;

    promoters.forEach((p) => {
      const res = calculatePromoterLedger(p, payments);
      salary += res.currentDueSalary;
      paid += res.totalPaid;
      pending += res.currentPending;
    });

    return {
      totalContractSalary: salary,
      totalPaidAll: paid,
      totalPendingAll: pending,
    };
  }, [promoters, payments]);

  // Filtered Payments list
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchesSearch =
        p.referenceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.remarks && p.remarks.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.promoterName && p.promoterName.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesPromoter = selectedPromoterFilter === 'all' || p.promoterId === selectedPromoterFilter;
      const matchesMethod = methodFilter === 'all' || p.paymentMethod === methodFilter;

      return matchesSearch && matchesPromoter && matchesMethod;
    });
  }, [payments, searchQuery, selectedPromoterFilter, methodFilter]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Salary & Payment Ledger
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Disburse marketing promoter compensations and automatically reconcile contract months
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onNavigateToMonthlyLedger}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm hover:bg-white/80 dark:hover:bg-slate-800 transition-all shadow-xs"
          >
            <span>Monthly Salary Report</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>

          {(isAdmin || permissions.canManagePayments) && (
            <button
              id="record-payment-top-btn"
              onClick={onOpenAddPayment}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 backdrop-blur-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Record Payment</span>
            </button>
          )}
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total Contractual Dues</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {formatCurrency(totalContractSalary)}
          </p>
          <p className="text-xs text-slate-400">Total committed across all deals</p>
        </div>

        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase">
            <span>Total Disbursed (Paid)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalPaidAll)}
          </p>
          <p className="text-xs text-slate-400">
            {Math.round((totalPaidAll / (totalContractSalary || 1)) * 100)}% of total dues paid
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 text-xs font-bold uppercase">
            <span>Outstanding Pending</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {formatCurrency(totalPendingAll)}
          </p>
          <p className="text-xs text-slate-400">Chronologically allocated to pending months</p>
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
            placeholder="Search reference ID, promoter, notes..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
          {/* Promoter Select */}
          <select
            value={selectedPromoterFilter}
            onChange={(e) => setSelectedPromoterFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white"
          >
            <option value="all">All Promoters ({promoters.length})</option>
            {promoters.map((p) => (
              <option key={p.promoterId} value={p.promoterId}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Method Select */}
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white"
          >
            <option value="all">All Payment Methods</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="upi">UPI</option>
            <option value="crypto">Cryptocurrency</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
          </select>
        </div>
      </div>

      {/* Payment Transactions Table */}
      {filteredPayments.length === 0 ? (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-12 text-center shadow-sm">
          <CreditCard className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No salary payments found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Record a salary disbursement to automatically update chronological ledger balances.
          </p>
          {(isAdmin || permissions.canManagePayments) && (
            <button
              onClick={onOpenAddPayment}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" /> Record First Payment
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 dark:text-slate-400 uppercase font-bold border-b border-white/40 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3.5">Payment Date</th>
                  <th className="px-4 py-3.5">Promoter</th>
                  <th className="px-4 py-3.5">Amount Disbursed</th>
                  <th className="px-4 py-3.5">Payment Method</th>
                  <th className="px-4 py-3.5">Reference / Txn ID</th>
                  <th className="px-4 py-3.5">Remarks</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium">
                {filteredPayments.map((payment) => (
                  <tr
                    key={payment.paymentId}
                    className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {payment.paymentDate}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        onClick={() => onSelectPromoter(payment.promoterId)}
                        className="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {payment.promoterName || 'Promoter'}
                      </button>
                    </td>

                    <td className="px-4 py-3.5 font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-4 py-3.5 uppercase text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {payment.paymentMethod.replace('_', ' ')}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                      {payment.referenceId}
                    </td>

                    <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                      {payment.remarks || '-'}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {(isAdmin || permissions.canManagePayments) && (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onOpenEditPayment(payment)}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800"
                            title="Edit Payment"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeletePayment(payment.paymentId)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10"
                            title="Delete Payment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
