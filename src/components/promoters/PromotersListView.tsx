import React, { useState, useMemo } from 'react';
import { Promoter, Post, SalaryPayment } from '../../types';
import {
  formatCurrency,
  formatNumber,
  calculatePromoterLedger,
  calculateDealProgress,
  formatDealPeriodDisplay,
} from '../../utils/calculations';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  Search,
  Plus,
  Filter,
  Eye,
  Edit2,
  Trash2,
  TrendingUp,
  CreditCard,
  ExternalLink,
  Twitter,
  Send,
  Calendar,
  DollarSign,
  Clock,
  LayoutGrid,
  Table as TableIcon,
  CheckCircle2,
  XCircle,
  MoreVertical,
} from 'lucide-react';

interface PromotersListViewProps {
  promoters: Promoter[];
  posts: Post[];
  payments: SalaryPayment[];
  onSelectPromoter: (promoterId: string) => void;
  onOpenAddPromoter: () => void;
  onOpenEditPromoter: (promoter: Promoter) => void;
  onDeletePromoter: (promoterId: string, name: string) => void;
  onOpenAddPostForPromoter: (promoterId: string) => void;
  onOpenAddPaymentForPromoter: (promoterId: string) => void;
}

export const PromotersListView: React.FC<PromotersListViewProps> = ({
  promoters,
  posts,
  payments,
  onSelectPromoter,
  onOpenAddPromoter,
  onOpenEditPromoter,
  onDeletePromoter,
  onOpenAddPostForPromoter,
  onOpenAddPaymentForPromoter,
}) => {
  const { isAdmin, permissions } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');

  const filteredPromoters = useMemo(() => {
    return promoters.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.remarks && p.remarks.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.twitterLink && p.twitterLink.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.telegramLink && p.telegramLink.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [promoters, searchQuery, statusFilter]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Promoters & Influencer Roster
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage agency marketing talent, channel contracts, social reach, and monthly remuneration
          </p>
        </div>

        {/* Action Button */}
        {(isAdmin || permissions.canManagePromoters) && (
          <button
            id="add-promoter-top-btn"
            onClick={onOpenAddPromoter}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 backdrop-blur-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Promoter</span>
          </button>
        )}
      </div>

      {/* Filter and View Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-4 rounded-2xl border border-white/60 dark:border-white/10 shadow-sm">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="search-promoters-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search promoter name, channels, notes..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 p-1 rounded-xl text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({promoters.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'active'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Active ({promoters.filter((p) => p.status === 'active').length})
            </button>
            <button
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                statusFilter === 'inactive'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Inactive ({promoters.filter((p) => p.status === 'inactive').length})
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex items-center p-1 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 rounded-xl">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'cards'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Promoters Content */}
      {filteredPromoters.length === 0 ? (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-12 text-center shadow-sm">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No promoters found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
            {searchQuery ? 'Try changing your search terms or filter.' : 'Get started by adding your first agency marketing promoter.'}
          </p>
          {(isAdmin || permissions.canManagePromoters) && (
            <button
              onClick={onOpenAddPromoter}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Promoter</span>
            </button>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        /* CARD GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredPromoters.map((promoter) => {
            const promoterPosts = posts.filter((p) => p.promoterId === promoter.promoterId);
            const { currentPending, totalPaid, currentDueSalary, startedMonthsCount } =
              calculatePromoterLedger(promoter, payments);
            const dealProgress = calculateDealProgress(
              promoter.dealStartDate,
              promoter.dealEndDate
            );

            return (
              <div
                key={promoter.promoterId}
                className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm hover:shadow-md hover:border-indigo-400/40 dark:hover:border-indigo-500/30 transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  {/* Top Bar: Name & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <button
                        onClick={() => onSelectPromoter(promoter.promoterId)}
                        className="text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-left flex items-center gap-1.5 group"
                      >
                        <span>{promoter.name}</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                      <p className="text-[11px] text-slate-400">
                        Joined on {promoter.joiningDate}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                        promoter.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 backdrop-blur-xs'
                          : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20 backdrop-blur-xs'
                      }`}
                    >
                      {promoter.status === 'active' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      {promoter.status}
                    </span>
                  </div>

                  {/* Social Channel Follower Stats */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {/* Twitter */}
                    <div className="p-2.5 rounded-2xl bg-sky-500/10 dark:bg-sky-950/40 border border-sky-500/20 backdrop-blur-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Twitter className="w-4 h-4 text-sky-500" />
                        <div>
                          <p className="text-[10px] uppercase font-bold text-sky-700 dark:text-sky-300">
                            Twitter
                          </p>
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {formatNumber(promoter.twitterFollowers)}
                          </p>
                        </div>
                      </div>
                      {promoter.twitterLink && (
                        <a
                          href={promoter.twitterLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 text-sky-600 hover:text-sky-800 dark:text-sky-400"
                          title="Open Twitter Channel"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {/* Telegram */}
                    <div className="p-2.5 rounded-2xl bg-blue-500/10 dark:bg-blue-950/40 border border-blue-500/20 backdrop-blur-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Send className="w-4 h-4 text-blue-500" />
                        <div>
                          <p className="text-[10px] uppercase font-bold text-blue-700 dark:text-blue-300">
                            Telegram
                          </p>
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {formatNumber(promoter.telegramFollowers)}
                          </p>
                        </div>
                      </div>
                      {promoter.telegramLink && (
                        <a
                          href={promoter.telegramLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 text-blue-600 hover:text-blue-800 dark:text-blue-400"
                          title="Open Telegram Channel"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Deal & Monthly Salary Overview */}
                  <div className="p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10 backdrop-blur-xs space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Monthly Salary:</span>
                      <span className="font-bold text-slate-900 dark:text-white text-sm">
                        {formatCurrency(promoter.salary)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Deal Period:</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {formatDealPeriodDisplay(promoter.dealStartDate, promoter.dealMonths || 1)}
                      </span>
                    </div>

                    {/* Deal Progress bar */}
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">{dealProgress.statusText}</span>
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {dealProgress.percentage}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200/60 dark:bg-slate-700/60 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            dealProgress.isExpired
                              ? 'bg-slate-400'
                              : 'bg-indigo-600 dark:bg-indigo-400'
                          }`}
                          style={{ width: `${dealProgress.percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Current Salary Ledger Summary */}
                    <div className="pt-2 border-t border-white/40 dark:border-white/10 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Paid</span>
                        <p className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(totalPaid)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">Current Pending</span>
                        <p className={`font-bold ${currentPending > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
                          {formatCurrency(currentPending)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Remarks preview if present */}
                  {promoter.remarks && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-2">
                      "{promoter.remarks}"
                    </p>
                  )}
                </div>

                {/* Card Action Buttons Toolbar */}
                <div className="p-3 bg-white/30 dark:bg-slate-800/30 backdrop-blur-xs border-t border-white/40 dark:border-white/10 flex items-center justify-between gap-1 text-xs">
                  <button
                    onClick={() => onSelectPromoter(promoter.promoterId)}
                    className="flex-1 py-1.5 px-2 rounded-xl font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>

                  {(isAdmin || permissions.canManagePosts) && (
                    <button
                      onClick={() => onOpenAddPostForPromoter(promoter.promoterId)}
                      className="flex-1 py-1.5 px-2 rounded-xl font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors flex items-center justify-center gap-1"
                      title="Add Social Media Post"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Post</span>
                    </button>
                  )}

                  {(isAdmin || permissions.canManagePayments) && (
                    <button
                      onClick={() => onOpenAddPaymentForPromoter(promoter.promoterId)}
                      className="flex-1 py-1.5 px-2 rounded-xl font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors flex items-center justify-center gap-1"
                      title="Record Salary Payment"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Pay</span>
                    </button>
                  )}

                  {(isAdmin || permissions.canManagePromoters) && (
                    <>
                      <button
                        onClick={() => onOpenEditPromoter(promoter)}
                        className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/60 transition-colors"
                        title="Edit Promoter Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onDeletePromoter(promoter.promoterId, promoter.name)}
                        className="p-1.5 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 transition-colors"
                        title="Delete Promoter"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider border-b border-white/40 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3.5">Promoter</th>
                  <th className="px-4 py-3.5">Channels & Followers</th>
                  <th className="px-4 py-3.5">Deal Period</th>
                  <th className="px-4 py-3.5">Monthly Salary</th>
                  <th className="px-4 py-3.5">Paid / Pending</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium text-slate-700 dark:text-slate-300">
                {filteredPromoters.map((promoter) => {
                  const { totalPaid, currentPending } = calculatePromoterLedger(promoter, payments);

                  return (
                    <tr
                      key={promoter.promoterId}
                      className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <button
                          onClick={() => onSelectPromoter(promoter.promoterId)}
                          className="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 text-left block"
                        >
                          {promoter.name}
                        </button>
                        <span className="text-[10px] text-slate-400">Joined: {promoter.joiningDate}</span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                            <Twitter className="w-3 h-3" />
                            {formatNumber(promoter.twitterFollowers)}
                          </span>
                          <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                            <Send className="w-3 h-3" />
                            {formatNumber(promoter.telegramFollowers)}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {formatDealPeriodDisplay(promoter.dealStartDate, promoter.dealMonths || 1)}
                        </p>
                        <span className="text-[10px] text-slate-400">
                          {promoter.dealStartDate} → {promoter.dealEndDate}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                        {formatCurrency(promoter.salary)}
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">
                          {formatCurrency(totalPaid)}
                        </span>
                        <span className={`text-[11px] ${currentPending > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
                          {formatCurrency(currentPending)} pending
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            promoter.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                              : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20'
                          }`}
                        >
                          {promoter.status}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onSelectPromoter(promoter.promoterId)}
                            className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-500/10"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {(isAdmin || permissions.canManagePromoters) && (
                            <>
                              <button
                                onClick={() => onOpenEditPromoter(promoter)}
                                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => onDeletePromoter(promoter.promoterId, promoter.name)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
