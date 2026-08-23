import React, { useState, useMemo } from 'react';
import { Promoter, Post, SalaryPayment } from '../../types';
import {
  calculatePerformanceMetrics,
  calculatePromoterLedger,
  calculateDealProgress,
  formatCurrency,
  formatNumber,
  formatPaymentAllocations,
  formatDealPeriodDisplay,
} from '../../utils/calculations';
import { exportSinglePromoterDossierPDF } from '../../utils/export';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ArrowLeft,
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  CreditCard,
  ExternalLink,
  Twitter,
  Send,
  Heart,
  Repeat2,
  MessageCircle,
  Eye,
  MousePointerClick,
  Plus,
  Edit2,
  Trash2,
  FileDown,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Filter,
  BarChart3,
  ListFilter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

interface PromoterDetailsViewProps {
  promoter: Promoter;
  posts: Post[];
  payments: SalaryPayment[];
  onBack: () => void;
  onOpenAddPost: () => void;
  onOpenEditPost: (post: Post) => void;
  onDeletePost: (postId: string) => void;
  onOpenAddPayment: () => void;
  onOpenEditPayment: (payment: SalaryPayment) => void;
  onDeletePayment: (paymentId: string) => void;
  onOpenEditPromoter: (promoter: Promoter) => void;
}

export const PromoterDetailsView: React.FC<PromoterDetailsViewProps> = ({
  promoter,
  posts,
  payments,
  onBack,
  onOpenAddPost,
  onOpenEditPost,
  onDeletePost,
  onOpenAddPayment,
  onOpenEditPayment,
  onDeletePayment,
  onOpenEditPromoter,
}) => {
  const { isAdmin, permissions } = useAuth();
  const { showToast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<'posts' | 'performance' | 'salary'>('posts');
  const [postSearch, setPostSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'twitter' | 'telegram'>('all');
  const [performanceDateFilter, setPerformanceDateFilter] = useState<'all' | 'this_month' | 'last_month' | 'deal'>('all');

  // Filter posts belonging strictly to this promoter
  const promoterPosts = useMemo(() => {
    return posts.filter((p) => p.promoterId === promoter.promoterId);
  }, [posts, promoter.promoterId]);

  // Dynamic Performance Metrics (Total, Average/Post, Highest/Post)
  const metrics = useMemo(() => {
    return calculatePerformanceMetrics(promoterPosts);
  }, [promoterPosts]);

  // Chronological Salary Ledger for this promoter
  const {
    ledgers,
    paymentAllocations,
    currentDueSalary,
    currentPending,
    totalPaid,
    startedMonthsCount,
    totalDealMonths,
  } = useMemo(() => {
    return calculatePromoterLedger(promoter, payments);
  }, [promoter, payments]);

  // Deal Progress calculation
  const dealProgress = useMemo(() => {
    return calculateDealProgress(promoter.dealStartDate, promoter.dealEndDate);
  }, [promoter.dealStartDate, promoter.dealEndDate]);

  // Posts filtered for list view
  const displayPosts = useMemo(() => {
    return promoterPosts.filter((p) => {
      const matchesSearch =
        p.postLink.toLowerCase().includes(postSearch.toLowerCase()) ||
        (p.remarks && p.remarks.toLowerCase().includes(postSearch.toLowerCase()));
      const matchesPlatform = platformFilter === 'all' || p.platform === platformFilter;
      return matchesSearch && matchesPlatform;
    });
  }, [promoterPosts, postSearch, platformFilter]);

  // Filtered posts for performance tab
  const performancePosts = useMemo(() => {
    const curDate = new Date();
    const curMonthKey = `${curDate.getFullYear()}-${String(curDate.getMonth() + 1).padStart(2, '0')}`;
    const lastMonthDate = new Date(curDate.getFullYear(), curDate.getMonth() - 1, 1);
    const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

    if (performanceDateFilter === 'this_month') {
      return promoterPosts.filter((p) => p.postDate.startsWith(curMonthKey));
    }
    if (performanceDateFilter === 'last_month') {
      return promoterPosts.filter((p) => p.postDate.startsWith(lastMonthKey));
    }
    if (performanceDateFilter === 'deal') {
      return promoterPosts.filter(
        (p) => p.postDate >= promoter.dealStartDate && p.postDate <= promoter.dealEndDate
      );
    }
    return promoterPosts;
  }, [promoterPosts, performanceDateFilter, promoter.dealStartDate, promoter.dealEndDate]);

  // Performance Tab Metrics based on sub-filter
  const performanceMetrics = useMemo(() => {
    return calculatePerformanceMetrics(performancePosts);
  }, [performancePosts]);

  // Chart data for posts
  const performanceChartData = useMemo(() => {
    return [...performancePosts]
      .sort((a, b) => new Date(a.postDate).getTime() - new Date(b.postDate).getTime())
      .map((p, idx) => ({
        index: `#${idx + 1}`,
        date: p.postDate.slice(5),
        likes: p.likes || 0,
        retweets: p.retweets || 0,
        comments: p.comments || 0,
        impressions: p.impressions || 0,
        linkClicks: p.linkClicks || 0,
      }));
  }, [performancePosts]);

  // Promoter payments list
  const promoterPayments = useMemo(() => {
    return payments
      .filter((p) => p.promoterId === promoter.promoterId)
      .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }, [payments, promoter.promoterId]);

  const handleExportPDF = () => {
    try {
      exportSinglePromoterDossierPDF(promoter, promoterPosts, promoterPayments, ledgers);
      showToast(`Exported full dossier for ${promoter.name}`, 'success');
    } catch (err: any) {
      showToast('Failed to export PDF: ' + err.message, 'error');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Back Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          id="back-to-promoters-btn"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm transition-all shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Promoters</span>
        </button>

        <div className="flex items-center gap-2">
          {(isAdmin || permissions.canExportData) && (
            <button
              id="export-promoter-pdf-btn"
              onClick={handleExportPDF}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm transition-all shadow-xs"
            >
              <FileDown className="w-4 h-4 text-indigo-500" />
              <span>Export Dossier (PDF)</span>
            </button>
          )}

          {(isAdmin || permissions.canManagePromoters) && (
            <button
              id="edit-promoter-btn"
              onClick={() => onOpenEditPromoter(promoter)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/40 hover:bg-white/70 dark:bg-slate-800/40 dark:hover:bg-slate-700/60 border border-white/60 dark:border-white/10 backdrop-blur-xs text-slate-800 dark:text-slate-200 font-semibold text-xs sm:text-sm transition-all"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Details</span>
            </button>
          )}
        </div>
      </div>

      {/* TOP PROMOTER PROFILE OVERVIEW HERO CARD */}
      <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Avatar & Core Metadata */}
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
              {promoter.name.charAt(0)}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {promoter.name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                    promoter.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                      : 'bg-white/40 text-slate-600 dark:bg-slate-800/40 dark:text-slate-400 border border-white/40 dark:border-white/10'
                  }`}
                >
                  {promoter.status === 'active' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  {promoter.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span>Joined: <strong>{promoter.joiningDate}</strong></span>
                <span>•</span>
                <span>Deal: <strong>{formatDealPeriodDisplay(promoter.dealStartDate, promoter.dealMonths || 1)}</strong></span>
                <span>•</span>
                <span>Total Posts Logged: <strong>{promoterPosts.length}</strong></span>
              </div>

              {promoter.remarks && (
                <p className="text-xs text-slate-600 dark:text-slate-400 italic pt-1">
                  "{promoter.remarks}"
                </p>
              )}
            </div>
          </div>

          {/* Quick Financial Snapshot */}
          <div className="flex flex-wrap items-center gap-4 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs p-4 rounded-2xl border border-white/60 dark:border-white/10">
            <div className="px-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Monthly Salary</p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(promoter.salary)}
              </p>
            </div>
            <div className="w-px h-8 bg-slate-200/60 dark:bg-slate-700/60 hidden sm:block" />
            <div className="px-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Total Paid</p>
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalPaid)}
              </p>
            </div>
            <div className="w-px h-8 bg-slate-200/60 dark:bg-slate-700/60 hidden sm:block" />
            <div className="px-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Current Pending</p>
              <p className={`text-lg font-extrabold ${currentPending > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
                {formatCurrency(currentPending)}
              </p>
            </div>
          </div>
        </div>

        {/* Channel Links and Follower badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/40 dark:border-white/10">
          {/* Twitter Channel */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-sky-500/10 border border-sky-500/20 backdrop-blur-xs">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-sky-500 text-white shadow-xs">
                <Twitter className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Twitter / X Audience
                </p>
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                  {formatNumber(promoter.twitterFollowers)} Followers
                </p>
              </div>
            </div>
            {promoter.twitterLink ? (
              <a
                href={promoter.twitterLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-700 dark:text-sky-300 font-semibold text-xs transition-colors"
              >
                <span>Visit Channel</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="text-xs text-slate-400">No link provided</span>
            )}
          </div>

          {/* Telegram Channel */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 backdrop-blur-xs">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Telegram Audience
                </p>
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {formatNumber(promoter.telegramFollowers)} Subscribers
                </p>
              </div>
            </div>
            {promoter.telegramLink ? (
              <a
                href={promoter.telegramLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 font-semibold text-xs transition-colors"
              >
                <span>Visit Channel</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="text-xs text-slate-400">No link provided</span>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 5: PERFORMANCE SUMMARY CARDS (Total, Avg/Post, Highest/Post) */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Dynamic Performance Summary
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically calculated in real-time across all {promoterPosts.length} logged posts
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {/* LIKES CARD */}
          <div className="p-4 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Likes
              </span>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <Heart className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Likes:</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(metrics.likes.total)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Average / Post:</span>
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  {formatNumber(metrics.likes.average)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Highest on Post:</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {formatNumber(metrics.likes.highest)}
                </span>
              </div>
            </div>
          </div>

          {/* RETWEETS CARD */}
          <div className="p-4 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Retweets
              </span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Repeat2 className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Retweets:</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(metrics.retweets.total)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Average / Post:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {formatNumber(metrics.retweets.average)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Highest on Post:</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {formatNumber(metrics.retweets.highest)}
                </span>
              </div>
            </div>
          </div>

          {/* COMMENTS CARD */}
          <div className="p-4 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Comments
              </span>
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <MessageCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Comments:</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(metrics.comments.total)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Average / Post:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {formatNumber(metrics.comments.average)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Highest on Post:</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {formatNumber(metrics.comments.highest)}
                </span>
              </div>
            </div>
          </div>

          {/* IMPRESSIONS CARD */}
          <div className="p-4 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                Impressions
              </span>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Eye className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Impressions:</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(metrics.impressions.total)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Average / Post:</span>
                <span className="font-bold text-purple-600 dark:text-purple-400">
                  {formatNumber(metrics.impressions.average)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Highest on Post:</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {formatNumber(metrics.impressions.highest)}
                </span>
              </div>
            </div>
          </div>

          {/* LINK CLICKS CARD */}
          <div className="p-4 rounded-3xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Link Clicks
              </span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <MousePointerClick className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Clicks:</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(metrics.linkClicks.total)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Average / Post:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {formatNumber(metrics.linkClicks.average)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Highest on Post:</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {formatNumber(metrics.linkClicks.highest)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TABS NAVIGATION BAR */}
      <div className="flex items-center gap-2 border-b border-white/40 dark:border-white/10">
        <button
          id="tab-promoter-posts"
          onClick={() => setActiveSubTab('posts')}
          className={`pb-3 px-4 font-bold text-sm transition-colors relative flex items-center gap-2 ${
            activeSubTab === 'posts'
              ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ListFilter className="w-4 h-4" />
          <span>Posts List ({promoterPosts.length})</span>
        </button>

        <button
          id="tab-promoter-performance"
          onClick={() => setActiveSubTab('performance')}
          className={`pb-3 px-4 font-bold text-sm transition-colors relative flex items-center gap-2 ${
            activeSubTab === 'performance'
              ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Performance Analytics & Charts</span>
        </button>

        <button
          id="tab-promoter-salary"
          onClick={() => setActiveSubTab('salary')}
          className={`pb-3 px-4 font-bold text-sm transition-colors relative flex items-center gap-2 ${
            activeSubTab === 'salary'
              ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Salary Ledger & Payment History</span>
        </button>
      </div>

      {/* TAB CONTENT 1: POSTS LIST */}
      {activeSubTab === 'posts' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-4 rounded-2xl border border-white/60 dark:border-white/10 shadow-sm">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={postSearch}
                onChange={(e) => setPostSearch(e.target.value)}
                placeholder="Search post remarks or URL..."
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center gap-1 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 p-1 rounded-xl text-xs">
                <button
                  onClick={() => setPlatformFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    platformFilter === 'all'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setPlatformFilter('twitter')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    platformFilter === 'twitter'
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Twitter
                </button>
                <button
                  onClick={() => setPlatformFilter('telegram')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    platformFilter === 'telegram'
                      ? 'bg-blue-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Telegram
                </button>
              </div>

              {(isAdmin || permissions.canManagePosts) && (
                <button
                  id="add-post-inside-details-btn"
                  onClick={onOpenAddPost}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-emerald-500/20 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Post</span>
                </button>
              )}
            </div>
          </div>

          {/* Posts Table */}
          {displayPosts.length === 0 ? (
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-10 text-center shadow-sm">
              <TrendingUp className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No posts logged for this promoter yet
              </p>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Add links, viral numbers, and audience reach for live social posts.
              </p>
              {(isAdmin || permissions.canManagePosts) && (
                <button
                  onClick={onOpenAddPost}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-500/20"
                >
                  <Plus className="w-4 h-4" /> Add First Post
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider border-b border-white/40 dark:border-white/10">
                    <tr>
                      <th className="px-4 py-3">Post Date</th>
                      <th className="px-4 py-3">Platform</th>
                      <th className="px-4 py-3">Post Link</th>
                      <th className="px-4 py-3 text-right">Likes</th>
                      <th className="px-4 py-3 text-right">Retweets</th>
                      <th className="px-4 py-3 text-right">Comments</th>
                      <th className="px-4 py-3 text-right">Impressions</th>
                      <th className="px-4 py-3 text-right">Link Clicks</th>
                      <th className="px-4 py-3">Last Updated</th>
                      <th className="px-4 py-3">Remarks</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium text-slate-700 dark:text-slate-300">
                    {displayPosts.map((post) => (
                      <tr
                        key={post.postId}
                        className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {post.postDate}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              post.platform === 'twitter'
                                ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20'
                                : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20'
                            }`}
                          >
                            {post.platform === 'twitter' ? (
                              <Twitter className="w-3 h-3" />
                            ) : (
                              <Send className="w-3 h-3" />
                            )}
                            {post.platform}
                          </span>
                        </td>

                        <td className="px-4 py-3 max-w-[200px] truncate">
                          <a
                            href={post.postLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 truncate"
                            title={post.postLink}
                          >
                            <span className="truncate">{post.postLink}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </td>

                        <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400">
                          {formatNumber(post.likes)}
                        </td>

                        <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {post.platform === 'telegram' ? '-' : formatNumber(post.retweets)}
                        </td>

                        <td className="px-4 py-3 text-right font-bold text-blue-600 dark:text-blue-400">
                          {formatNumber(post.comments)}
                        </td>

                        <td className="px-4 py-3 text-right font-bold text-purple-600 dark:text-purple-400">
                          {formatNumber(post.impressions)}
                        </td>

                        <td className="px-4 py-3 text-right font-bold text-amber-600 dark:text-amber-400">
                          {formatNumber(post.linkClicks)}
                        </td>

                        <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                          {post.updateDate || post.postDate}
                        </td>

                        <td className="px-4 py-3 max-w-[180px] truncate text-slate-500 dark:text-slate-400">
                          {post.remarks || '-'}
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {(isAdmin || permissions.canManagePosts) && (
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => onOpenEditPost(post)}
                                className="p-1 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800"
                                title="Edit Post"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onDeletePost(post.postId)}
                                className="p-1 rounded-lg text-rose-600 hover:bg-rose-500/10"
                                title="Delete Post"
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
      )}

      {/* TAB CONTENT 2: PERFORMANCE ANALYTICS & CHARTS */}
      {activeSubTab === 'performance' && (
        <div className="space-y-6">
          {/* Performance Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-4 rounded-2xl border border-white/60 dark:border-white/10 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Filter Overall Performance Data
            </h3>

            <div className="flex items-center gap-1.5 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 p-1 rounded-xl text-xs">
              <button
                onClick={() => setPerformanceDateFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  performanceDateFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Posts ({promoterPosts.length})
              </button>
              <button
                onClick={() => setPerformanceDateFilter('this_month')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  performanceDateFilter === 'this_month'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                This Month
              </button>
              <button
                onClick={() => setPerformanceDateFilter('last_month')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  performanceDateFilter === 'last_month'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Last Month
              </button>
              <button
                onClick={() => setPerformanceDateFilter('deal')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  performanceDateFilter === 'deal'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Current Deal Period
              </button>
            </div>
          </div>

          {/* Detailed Metric Aggregate Table */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-5 shadow-sm overflow-x-auto">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Overall Performance Metrics Table
            </h4>
            <table className="w-full text-left text-xs">
              <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 uppercase font-bold border-b border-white/40 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3">Metric</th>
                  <th className="px-4 py-3">Total Volume</th>
                  <th className="px-4 py-3">Average per Post</th>
                  <th className="px-4 py-3">Highest on Single Post</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 dark:divide-white/5 font-semibold">
                <tr>
                  <td className="px-4 py-3 text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <Heart className="w-4 h-4" /> Likes
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-white font-bold">
                    {formatNumber(performanceMetrics.likes.total)}
                  </td>
                  <td className="px-4 py-3">{formatNumber(performanceMetrics.likes.average)}</td>
                  <td className="px-4 py-3 text-rose-600 font-bold">{formatNumber(performanceMetrics.likes.highest)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Repeat2 className="w-4 h-4" /> Retweets
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-white font-bold">
                    {formatNumber(performanceMetrics.retweets.total)}
                  </td>
                  <td className="px-4 py-3">{formatNumber(performanceMetrics.retweets.average)}</td>
                  <td className="px-4 py-3 text-emerald-600 font-bold">{formatNumber(performanceMetrics.retweets.highest)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4" /> Comments
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-white font-bold">
                    {formatNumber(performanceMetrics.comments.total)}
                  </td>
                  <td className="px-4 py-3">{formatNumber(performanceMetrics.comments.average)}</td>
                  <td className="px-4 py-3 text-blue-600 font-bold">{formatNumber(performanceMetrics.comments.highest)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                    <Eye className="w-4 h-4" /> Impressions
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-white font-bold">
                    {formatNumber(performanceMetrics.impressions.total)}
                  </td>
                  <td className="px-4 py-3">{formatNumber(performanceMetrics.impressions.average)}</td>
                  <td className="px-4 py-3 text-purple-600 font-bold">{formatNumber(performanceMetrics.impressions.highest)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <MousePointerClick className="w-4 h-4" /> Link Clicks
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-white font-bold">
                    {formatNumber(performanceMetrics.linkClicks.total)}
                  </td>
                  <td className="px-4 py-3">{formatNumber(performanceMetrics.linkClicks.average)}</td>
                  <td className="px-4 py-3 text-amber-600 font-bold">{formatNumber(performanceMetrics.linkClicks.highest)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Performance Charts Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Likes and Retweets per post */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Likes & Retweets per Post
              </h4>
              <p className="text-xs text-slate-500 mb-4">Post-by-post viral reaction comparison</p>
              <div className="h-64 w-full">
                {performanceChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No posts to chart
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performanceChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(15, 23, 42, 0.85)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255, 255, 255, 0.15)',
                          borderRadius: '12px',
                          color: '#fff',
                          fontSize: '11px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="likes" fill="#f43f5e" name="Likes" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="retweets" fill="#10b981" name="Retweets" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Impressions and Link Clicks per post */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Impressions & Link Clicks per Post
              </h4>
              <p className="text-xs text-slate-500 mb-4">Audience exposure and traffic conversion</p>
              <div className="h-64 w-full">
                {performanceChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No posts to chart
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={performanceChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(15, 23, 42, 0.85)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255, 255, 255, 0.15)',
                          borderRadius: '12px',
                          color: '#fff',
                          fontSize: '11px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line
                        type="monotone"
                        dataKey="impressions"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        name="Impressions"
                      />
                      <Line
                        type="monotone"
                        dataKey="linkClicks"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        name="Link Clicks"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: SALARY LEDGER & PAYMENT ALLOCATION HISTORY */}
      {activeSubTab === 'salary' && (
        <div className="space-y-6">
          {/* Action Header */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Chronological Monthly Salary Ledger
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Automatically allocates all payments to the earliest pending contract dues without double counting
              </p>
            </div>

            {(isAdmin || permissions.canManagePayments) && (
              <button
                id="record-payment-inside-details-btn"
                onClick={onOpenAddPayment}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-500/20 backdrop-blur-xs transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Record Salary Payment</span>
              </button>
            )}
          </div>

          {/* Month-by-Month Contract Ledger Table */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/40 dark:border-white/10 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Contractual Month Schedule
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Monthly Rate: <strong>{formatCurrency(promoter.salary)}</strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 dark:text-slate-400 uppercase font-bold border-b border-white/40 dark:border-white/10">
                  <tr>
                    <th className="px-4 py-3">Contract Month</th>
                    <th className="px-4 py-3">Salary Due</th>
                    <th className="px-4 py-3">Paid Amount</th>
                    <th className="px-4 py-3">Pending Amount</th>
                    <th className="px-4 py-3">Payment Status</th>
                    <th className="px-4 py-3">Allocated Transactions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium">
                  {ledgers.map((ledger) => (
                    <tr
                      key={ledger.monthKey}
                      className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                        {ledger.monthDisplay}
                      </td>

                      <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-300">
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
                              : ledger.status === 'upcoming'
                              ? 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20'
                          }`}
                        >
                          {ledger.status === 'upcoming' ? 'Upcoming' : ledger.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {ledger.allocatedPayments.length === 0 ? (
                          <span className="text-slate-400 text-[11px]">
                            {ledger.status === 'upcoming' ? 'Upcoming contract month' : 'No payments allocated'}
                          </span>
                        ) : (
                          <div className="flex flex-col gap-1">
                            {ledger.allocatedPayments.map((alloc, i) => (
                              <span
                                key={i}
                                className="text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                              >
                                {formatCurrency(alloc.amount)} on {alloc.date} ({alloc.referenceId})
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* Total Footer Row */}
                <tfoot className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xs font-bold border-t border-white/40 dark:border-white/10">
                  <tr>
                    <td className="px-4 py-3 text-slate-900 dark:text-white">
                      CURRENT DUES ({startedMonthsCount} OF {totalDealMonths} MO ELAPSED)
                    </td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{formatCurrency(currentDueSalary)}</td>
                    <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">{formatCurrency(totalPaid)}</td>
                    <td className="px-4 py-3 text-amber-600 dark:text-amber-400">{formatCurrency(currentPending)}</td>
                    <td className="px-4 py-3" colSpan={2}>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                        {currentPending === 0
                          ? 'All active elapsed months fully settled'
                          : `${formatCurrency(currentPending)} outstanding balance for started months`}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Payment Disbursed Transactions History */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/40 dark:border-white/10 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Payment Transactions History ({promoterPayments.length})
                </h4>
                <p className="text-[11px] text-slate-400">
                  Chronological disbursements with automatic FIFO ledger month allocation
                </p>
              </div>
            </div>

            {promoterPayments.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No payment transactions recorded for this promoter yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 dark:text-slate-400 uppercase font-bold border-b border-white/40 dark:border-white/10">
                    <tr>
                      <th className="px-4 py-3">Payment Date</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Reference / Txn ID</th>
                      <th className="px-4 py-3">Ledger Allocation</th>
                      <th className="px-4 py-3">Remarks</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium">
                    {promoterPayments.map((payment) => {
                      const allocItems = paymentAllocations.get(payment.paymentId);

                      return (
                        <tr
                          key={payment.paymentId}
                          className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {payment.paymentDate}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="px-4 py-3 uppercase text-[10px] font-bold text-slate-600 dark:text-slate-300">
                            {payment.paymentMethod.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {payment.referenceId}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                              {formatPaymentAllocations(allocItems)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                            {payment.remarks || '-'}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {(isAdmin || permissions.canManagePayments) && (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => onOpenEditPayment(payment)}
                                  className="p-1 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800"
                                  title="Edit Payment"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => onDeletePayment(payment.paymentId)}
                                  className="p-1 rounded-lg text-rose-600 hover:bg-rose-500/10"
                                  title="Delete Payment"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
