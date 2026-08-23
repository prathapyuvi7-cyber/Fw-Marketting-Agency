import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Promoter, PromoterStatus } from '../../types';
import { calculateDealEndDate } from '../../utils/calculations';
import { addPromoter, updatePromoter } from '../../services/db';
import { useToast } from '../../context/ToastContext';
import { Calendar, User, DollarSign, MessageSquare, ExternalLink, Hash, Check } from 'lucide-react';

interface PromoterModalProps {
  isOpen: boolean;
  onClose: () => void;
  promoterToEdit?: Promoter | null;
}

export const PromoterModal: React.FC<PromoterModalProps> = ({
  isOpen,
  onClose,
  promoterToEdit,
}) => {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const [name, setName] = useState('');
  const [twitterLink, setTwitterLink] = useState('');
  const [telegramLink, setTelegramLink] = useState('');
  const [twitterFollowers, setTwitterFollowers] = useState<number | string>(0);
  const [telegramFollowers, setTelegramFollowers] = useState<number | string>(0);
  const [joiningDate, setJoiningDate] = useState(todayStr);
  const [salary, setSalary] = useState<number | string>(50000);
  const [dealStartDate, setDealStartDate] = useState(todayStr);
  const [dealMonths, setDealMonths] = useState<number | string>(6);
  const [dealEndDate, setDealEndDate] = useState('');
  const [status, setStatus] = useState<PromoterStatus>('active');
  const [remarks, setRemarks] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (promoterToEdit) {
      setName(promoterToEdit.name);
      setTwitterLink(promoterToEdit.twitterLink || '');
      setTelegramLink(promoterToEdit.telegramLink || '');
      setTwitterFollowers(promoterToEdit.twitterFollowers || 0);
      setTelegramFollowers(promoterToEdit.telegramFollowers || 0);
      setJoiningDate(promoterToEdit.joiningDate || todayStr);
      setSalary(promoterToEdit.salary || 0);
      setDealStartDate(promoterToEdit.dealStartDate || todayStr);
      setDealMonths(promoterToEdit.dealMonths || 6);
      setDealEndDate(promoterToEdit.dealEndDate || '');
      setStatus(promoterToEdit.status || 'active');
      setRemarks(promoterToEdit.remarks || '');
    } else {
      setName('');
      setTwitterLink('');
      setTelegramLink('');
      setTwitterFollowers(0);
      setTelegramFollowers(0);
      setJoiningDate(todayStr);
      setSalary(50000);
      setDealStartDate(todayStr);
      setDealMonths(6);
      setDealEndDate(calculateDealEndDate(todayStr, 6));
      setStatus('active');
      setRemarks('');
    }
    setErrors({});
  }, [promoterToEdit, isOpen]);

  // Automatically compute Deal End Date when start date or months changes
  useEffect(() => {
    if (dealStartDate && Number(dealMonths) > 0) {
      const calculated = calculateDealEndDate(dealStartDate, Number(dealMonths));
      setDealEndDate(calculated);
    }
  }, [dealStartDate, dealMonths]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Promoter name is required';
    if (Number(salary) < 0) errs.salary = 'Salary cannot be negative';
    if (!dealStartDate) errs.dealStartDate = 'Deal start date is required';
    if (Number(dealMonths) <= 0) errs.dealMonths = 'Deal months must be greater than 0';
    if (!dealEndDate) errs.dealEndDate = 'Deal end date is required';
    if (Number(twitterFollowers) < 0) errs.twitterFollowers = 'Followers cannot be negative';
    if (Number(telegramFollowers) < 0) errs.telegramFollowers = 'Followers cannot be negative';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please fix the validation errors in the form', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const data = {
        name: name.trim(),
        twitterLink: twitterLink.trim(),
        telegramLink: telegramLink.trim(),
        twitterFollowers: Number(twitterFollowers) || 0,
        telegramFollowers: Number(telegramFollowers) || 0,
        joiningDate,
        salary: Number(salary) || 0,
        dealStartDate,
        dealMonths: Number(dealMonths) || 1,
        dealEndDate,
        status,
        remarks: remarks.trim(),
      };

      if (promoterToEdit) {
        await updatePromoter(promoterToEdit.promoterId, data);
        showToast(`Promoter "${name}" updated successfully`, 'success');
      } else {
        await addPromoter(data);
        showToast(`Promoter "${name}" added successfully`, 'success');
      }
      onClose();
    } catch (err: any) {
      console.error('Error saving promoter:', err);
      showToast(`Error: ${err?.message || 'Failed to save promoter'}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      id="promoter-modal"
      isOpen={isOpen}
      onClose={onClose}
      title={promoterToEdit ? 'Edit Promoter' : 'Add New Promoter'}
      subtitle="Configure promoter profiles, deal terms, and compensation packages"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Promoter Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="promoter-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma (Crypto & Tech)"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                required
              />
            </div>
            {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
          </div>

          {/* Twitter Link */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Twitter / X Channel URL
            </label>
            <div className="relative">
              <ExternalLink className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="promoter-twitter-link"
                type="url"
                value={twitterLink}
                onChange={(e) => setTwitterLink(e.target.value)}
                placeholder="https://twitter.com/username"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Telegram Link */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Telegram Channel / Group URL
            </label>
            <div className="relative">
              <ExternalLink className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="promoter-telegram-link"
                type="url"
                value={telegramLink}
                onChange={(e) => setTelegramLink(e.target.value)}
                placeholder="https://t.me/channel_name"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Twitter Followers */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Twitter Followers Count
            </label>
            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="promoter-twitter-followers"
                type="number"
                min="0"
                value={twitterFollowers}
                onChange={(e) => setTwitterFollowers(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Telegram Followers */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Telegram Followers / Members
            </label>
            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="promoter-telegram-followers"
                type="number"
                min="0"
                value={telegramFollowers}
                onChange={(e) => setTelegramFollowers(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Financial & Deal Section */}
        <div className="p-4 rounded-3xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Deal & Compensation Package
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Monthly Salary */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Monthly Salary (₹ INR) *
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="promoter-salary-input"
                  type="number"
                  min="0"
                  step="1"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              {errors.salary && <p className="text-xs text-rose-500 mt-1">{errors.salary}</p>}
            </div>

            {/* Deal Start Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Deal Start Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="promoter-deal-start-input"
                  type="date"
                  value={dealStartDate}
                  onChange={(e) => setDealStartDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>

            {/* Deal Months */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Deal Duration (Months) *
              </label>
              <input
                id="promoter-deal-months-input"
                type="number"
                min="1"
                max="60"
                value={dealMonths}
                onChange={(e) => setDealMonths(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          {/* Deal End Date Calculation Banner */}
          <div className="flex flex-wrap items-center justify-between p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-xs">
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              Calculated Deal End Date:
            </span>
            <span className="font-bold text-indigo-700 dark:text-indigo-300 text-sm">
              {dealEndDate ? new Date(dealEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}
            </span>
          </div>
        </div>

        {/* Status & Joining Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Joining Date
            </label>
            <input
              id="promoter-joining-date"
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="status-active-btn"
                onClick={() => setStatus('active')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  status === 'active'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                    : 'bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                {status === 'active' && <Check className="w-3.5 h-3.5" />}
                Active
              </button>
              <button
                type="button"
                id="status-inactive-btn"
                onClick={() => setStatus('inactive')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  status === 'inactive'
                    ? 'bg-slate-700 text-white shadow-md shadow-slate-500/20'
                    : 'bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                {status === 'inactive' && <Check className="w-3.5 h-3.5" />}
                Inactive
              </button>
            </div>
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Remarks & Strategic Notes
          </label>
          <div className="relative">
            <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <textarea
              id="promoter-remarks"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Specializes in DeFi narratives, AMA sessions, high conversion links..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/40 dark:border-white/10">
          <button
            id="promoter-cancel-btn"
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40 rounded-2xl transition-colors"
          >
            Cancel
          </button>
          <button
            id="promoter-submit-btn"
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 transition-all disabled:opacity-50"
          >
            {submitting ? 'Saving...' : promoterToEdit ? 'Update Promoter' : 'Add Promoter'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
