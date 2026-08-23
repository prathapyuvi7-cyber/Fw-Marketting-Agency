import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Promoter, SalaryPayment, PaymentMethod } from '../../types';
import { addSalaryPayment, updateSalaryPayment } from '../../services/db';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/calculations';
import {
  Calendar,
  DollarSign,
  CreditCard,
  Hash,
  MessageSquare,
  User,
  Info,
  CheckCircle2,
} from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentToEdit?: SalaryPayment | null;
  promoters: Promoter[];
  defaultPromoterId?: string;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  paymentToEdit,
  promoters,
  defaultPromoterId,
}) => {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  const [promoterId, setPromoterId] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayStr);
  const [amount, setAmount] = useState<number | string>(25000);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [referenceId, setReferenceId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (paymentToEdit) {
      setPromoterId(paymentToEdit.promoterId);
      setPaymentDate(paymentToEdit.paymentDate || todayStr);
      setAmount(paymentToEdit.amount || 0);
      setPaymentMethod(paymentToEdit.paymentMethod || 'bank_transfer');
      setReferenceId(paymentToEdit.referenceId || '');
      setRemarks(paymentToEdit.remarks || '');
    } else {
      setPromoterId(defaultPromoterId || (promoters.length > 0 ? promoters[0].promoterId : ''));
      setPaymentDate(todayStr);
      const defaultPromoter = promoters.find((p) => p.promoterId === (defaultPromoterId || (promoters.length > 0 ? promoters[0].promoterId : '')));
      setAmount(defaultPromoter?.salary ? defaultPromoter.salary : 25000);
      setPaymentMethod('bank_transfer');
      setReferenceId(`TXN-${Date.now().toString().slice(-6)}`);
      setRemarks('');
    }
    setErrors({});
  }, [paymentToEdit, isOpen, defaultPromoterId, promoters]);

  const selectedPromoter = promoters.find((p) => p.promoterId === promoterId);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!promoterId) errs.promoterId = 'Please select a promoter';
    if (!paymentDate) errs.paymentDate = 'Payment date is required';
    
    const amountStr = String(amount).trim();
    const numAmount = Number(amountStr);
    if (amountStr === '' || isNaN(numAmount) || numAmount <= 0) {
      errs.amount = 'Payment amount must be greater than 0';
    } else if (!Number.isInteger(numAmount) || amountStr.includes('.')) {
      errs.amount = 'Decimal values are not accepted. Please enter a positive whole INR amount';
    }
    
    if (!referenceId.trim()) errs.referenceId = 'Reference or Transaction ID is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please fix the validation errors in the payment form', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const wholeAmount = Math.round(Number(amount));
      const paymentData = {
        promoterId,
        promoterName: selectedPromoter?.name || 'Promoter',
        paymentDate,
        amount: wholeAmount,
        paymentMethod,
        referenceId: referenceId.trim(),
        remarks: remarks.trim(),
      };

      if (paymentToEdit) {
        await updateSalaryPayment(paymentToEdit.paymentId, paymentData);
        showToast('Payment record updated and ledger recalculated', 'success');
      } else {
        await addSalaryPayment(paymentData);
        showToast(`Payment of ${formatCurrency(wholeAmount)} recorded successfully!`, 'success');
      }
      onClose();
    } catch (err: any) {
      console.error('Error saving payment:', err);
      showToast(`Error: ${err?.message || 'Failed to record payment'}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      id="payment-modal"
      isOpen={isOpen}
      onClose={onClose}
      title={paymentToEdit ? 'Edit Salary Payment' : 'Record Salary Payment'}
      subtitle="Disburse salary funds and automatically update chronological dues"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Promoter Selection */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Recipient Promoter *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              id="payment-promoter-select"
              value={promoterId}
              onChange={(e) => {
                setPromoterId(e.target.value);
                const p = promoters.find((prom) => prom.promoterId === e.target.value);
                if (p && !paymentToEdit) {
                  setAmount(p.salary);
                }
              }}
              disabled={!!defaultPromoterId && !paymentToEdit}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
              required
            >
              <option value="">Select promoter...</option>
              {promoters.map((p) => (
                <option key={p.promoterId} value={p.promoterId}>
                  {p.name} — Monthly Salary: {formatCurrency(p.salary)}
                </option>
              ))}
            </select>
          </div>
          {errors.promoterId && <p className="text-xs text-rose-500 mt-1">{errors.promoterId}</p>}
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Payment Amount (₹ INR) *
            </label>
            <div className="relative">
              <DollarSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="payment-amount-input"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-base font-bold focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            {errors.amount && <p className="text-xs text-rose-500 mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Payment Date *
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="payment-date-input"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            {errors.paymentDate && <p className="text-xs text-rose-500 mt-1">{errors.paymentDate}</p>}
          </div>
        </div>

        {/* Payment Method & Reference ID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Payment Method *
            </label>
            <div className="relative">
              <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                id="payment-method-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="bank_transfer">Bank Transfer (NEFT/IMPS/RTGS)</option>
                <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
                <option value="crypto">Cryptocurrency (USDT / USDC / ETH)</option>
                <option value="cash">Cash Voucher</option>
                <option value="cheque">Cheque</option>
                <option value="other">Other / Wire</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Reference / Transaction ID *
            </label>
            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="payment-reference-input"
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. HDFC-NFT-89123 or UPI-TXN-49102"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            {errors.referenceId && <p className="text-xs text-rose-500 mt-1">{errors.referenceId}</p>}
          </div>
        </div>

        {/* Dynamic Allocation Explanation Banner */}
        <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-white">
              Chronological Auto-Allocation:
            </span>{' '}
            This payment will automatically satisfy any oldest outstanding salary dues first before applying to future contract months.
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Remarks / Payment Notes
          </label>
          <div className="relative">
            <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <textarea
              id="payment-remarks-input"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. June partial advance + performance bonus clearance"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/40 dark:border-white/10">
          <button
            id="payment-cancel-btn"
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40 rounded-2xl transition-colors"
          >
            Cancel
          </button>
          <button
            id="payment-submit-btn"
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 transition-all disabled:opacity-50"
          >
            {submitting ? 'Recording...' : paymentToEdit ? 'Update Payment' : 'Record Payment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
