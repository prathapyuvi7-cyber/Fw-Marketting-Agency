import React, { useState, useMemo } from 'react';
import { Promoter, Post, SalaryPayment } from '../../types';
import { StatCard } from '../common/StatCard';
import { formatCurrency, formatNumber, calculatePromoterLedger } from '../../utils/calculations';
import {
  Users,
  UserCheck,
  TrendingUp,
  Heart,
  Repeat2,
  MessageCircle,
  Eye,
  MousePointerClick,
  DollarSign,
  CheckCircle2,
  Clock,
  Calendar,
  Filter,
  Plus,
  ArrowUpRight,
  Sparkles,
  Award,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

interface DashboardViewProps {
  promoters: Promoter[];
  posts: Post[];
  payments: SalaryPayment[];
  onOpenAddPromoter: () => void;
  onOpenAddPost: () => void;
  onOpenAddPayment: () => void;
  onSelectPromoter: (promoterId: string) => void;
  onNavigateToTab: (tab: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  promoters,
  posts,
  payments,
  onOpenAddPromoter,
  onOpenAddPost,
  onOpenAddPayment,
  onSelectPromoter,
  onNavigateToTab,
}) => {
  const [timeFilter, setTimeFilter] = useState<'all' | 'this_month' | 'last_month' | 'custom'>('all');
  const [chartMetric, setChartMetric] = useState<'all' | 'likes' | 'retweets' | 'comments' | 'impressions' | 'linkClicks'>('all');

  const currentDate = new Date();
  const currentMonthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  
  const lastMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

  // Filter posts based on selected time
  const filteredPosts = useMemo(() => {
    if (timeFilter === 'this_month') {
      return posts.filter((p) => p.postDate.startsWith(currentMonthKey));
    }
    if (timeFilter === 'last_month') {
      return posts.filter((p) => p.postDate.startsWith(lastMonthKey));
    }
    return posts;
  }, [posts, timeFilter, currentMonthKey, lastMonthKey]);

  // Aggregate metrics
  const stats = useMemo(() => {
    const totalPromoters = promoters.length;
    const activePromoters = promoters.filter((p) => p.status === 'active').length;
    const totalPosts = filteredPosts.length;

    const totalLikes = filteredPosts.reduce((s, p) => s + (p.likes || 0), 0);
    const totalRetweets = filteredPosts.reduce((s, p) => s + (p.retweets || 0), 0);
    const totalComments = filteredPosts.reduce((s, p) => s + (p.comments || 0), 0);
    const totalImpressions = filteredPosts.reduce((s, p) => s + (p.impressions || 0), 0);
    const totalLinkClicks = filteredPosts.reduce((s, p) => s + (p.linkClicks || 0), 0);

    // Global Financials from full chronological ledgers
    let totalSalaryDue = 0;
    let totalPaid = 0;
    let totalPendingPayment = 0;

    promoters.forEach((promoter) => {
      const { currentDueSalary, totalPaid: pPaid, currentPending: pPending } = calculatePromoterLedger(
        promoter,
        payments
      );
      totalSalaryDue += currentDueSalary;
      totalPaid += pPaid;
      totalPendingPayment += pPending;
    });

    // Current Month Payments
    const currentMonthPayments = payments
      .filter((p) => p.paymentDate.startsWith(currentMonthKey))
      .reduce((s, p) => s + (p.amount || 0), 0);

    return {
      totalPromoters,
      activePromoters,
      totalPosts,
      totalLikes,
      totalRetweets,
      totalComments,
      totalImpressions,
      totalLinkClicks,
      totalSalaryDue,
      totalPaid,
      totalPendingPayment,
      currentMonthPayments,
    };
  }, [promoters, filteredPosts, payments, currentMonthKey]);

  // Time-series Chart Data (grouped by date or month)
  const chartData = useMemo(() => {
    // Sort posts chronologically
    const sorted = [...filteredPosts].sort(
      (a, b) => new Date(a.postDate).getTime() - new Date(b.postDate).getTime()
    );

    // Aggregate by date or month
    const map = new Map<string, { date: string; likes: number; retweets: number; comments: number; impressions: number; linkClicks: number }>();

    sorted.forEach((post) => {
      const dateKey = post.postDate.slice(5); // e.g. "05-10"
      if (!map.has(dateKey)) {
        map.set(dateKey, {
          date: dateKey,
          likes: 0,
          retweets: 0,
          comments: 0,
          impressions: 0,
          linkClicks: 0,
        });
      }
      const entry = map.get(dateKey)!;
      entry.likes += post.likes || 0;
      entry.retweets += post.retweets || 0;
      entry.comments += post.comments || 0;
      entry.impressions += post.impressions || 0;
      entry.linkClicks += post.linkClicks || 0;
    });

    return Array.from(map.values());
  }, [filteredPosts]);

  // Top Performing Promoters by total engagement
  const topPromoters = useMemo(() => {
    return promoters
      .map((promoter) => {
        const promoterPosts = posts.filter((p) => p.promoterId === promoter.promoterId);
        const totalEngagement = promoterPosts.reduce(
          (s, p) => s + p.likes + p.retweets + p.comments + p.linkClicks,
          0
        );
        const totalImpressions = promoterPosts.reduce((s, p) => s + p.impressions, 0);
        return {
          ...promoter,
          postsCount: promoterPosts.length,
          totalEngagement,
          totalImpressions,
        };
      })
      .sort((a, b) => b.totalEngagement - a.totalEngagement)
      .slice(0, 4);
  }, [promoters, posts]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Quick Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Agency Management Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time analytics for influencers, viral campaign metrics, and salary ledger
          </p>
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs rounded-xl border border-white/60 dark:border-white/10 text-xs">
            <button
              id="filter-all-time"
              onClick={() => setTimeFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                timeFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Time
            </button>
            <button
              id="filter-this-month"
              onClick={() => setTimeFilter('this_month')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                timeFilter === 'this_month'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              This Month
            </button>
            <button
              id="filter-last-month"
              onClick={() => setTimeFilter('last_month')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                timeFilter === 'last_month'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Last Month
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: PROMOTER & CONTENT METRICS */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Promoter & Content Volume
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          <StatCard
            id="stat-total-promoters"
            title="Total Promoters"
            value={stats.totalPromoters}
            subtitle={`${stats.activePromoters} active contracts`}
            icon={Users}
            iconColor="text-indigo-600 dark:text-indigo-400"
            iconBg="bg-indigo-50 dark:bg-indigo-950/50"
            onClick={() => onNavigateToTab('promoters')}
          />
          <StatCard
            id="stat-active-promoters"
            title="Active Promoters"
            value={stats.activePromoters}
            subtitle={`${Math.round((stats.activePromoters / (stats.totalPromoters || 1)) * 100)}% active rate`}
            icon={UserCheck}
            iconColor="text-emerald-600 dark:text-emerald-400"
            iconBg="bg-emerald-50 dark:bg-emerald-950/50"
            onClick={() => onNavigateToTab('promoters')}
          />
          <StatCard
            id="stat-total-posts"
            title="Total Posts"
            value={stats.totalPosts}
            subtitle="Across Twitter & Telegram"
            icon={TrendingUp}
            iconColor="text-blue-600 dark:text-blue-400"
            iconBg="bg-blue-50 dark:bg-blue-950/50"
            onClick={() => onNavigateToTab('posts')}
          />
          <StatCard
            id="stat-total-impressions"
            title="Total Impressions"
            value={formatNumber(stats.totalImpressions)}
            subtitle="Aggregate audience reach"
            icon={Eye}
            iconColor="text-purple-600 dark:text-purple-400"
            iconBg="bg-purple-50 dark:bg-purple-950/50"
          />
        </div>
      </div>

      {/* SECTION 2: SOCIAL ENGAGEMENT PERFORMANCE STATS */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Social Engagement Breakdown
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <StatCard
            id="stat-total-likes"
            title="Total Likes"
            value={formatNumber(stats.totalLikes)}
            subtitle={stats.totalPosts ? `${Math.round(stats.totalLikes / stats.totalPosts)} avg / post` : '0 avg'}
            icon={Heart}
            iconColor="text-rose-600 dark:text-rose-400"
            iconBg="bg-rose-50 dark:bg-rose-950/50"
          />
          <StatCard
            id="stat-total-retweets"
            title="Total Retweets"
            value={formatNumber(stats.totalRetweets)}
            subtitle={stats.totalPosts ? `${Math.round(stats.totalRetweets / stats.totalPosts)} avg / post` : '0 avg'}
            icon={Repeat2}
            iconColor="text-emerald-600 dark:text-emerald-400"
            iconBg="bg-emerald-50 dark:bg-emerald-950/50"
          />
          <StatCard
            id="stat-total-comments"
            title="Total Comments"
            value={formatNumber(stats.totalComments)}
            subtitle={stats.totalPosts ? `${Math.round(stats.totalComments / stats.totalPosts)} avg / post` : '0 avg'}
            icon={MessageCircle}
            iconColor="text-blue-600 dark:text-blue-400"
            iconBg="bg-blue-50 dark:bg-blue-950/50"
          />
          <StatCard
            id="stat-total-link-clicks"
            title="Total Link Clicks"
            value={formatNumber(stats.totalLinkClicks)}
            subtitle={stats.totalPosts ? `${Math.round(stats.totalLinkClicks / stats.totalPosts)} avg / post` : '0 avg'}
            icon={MousePointerClick}
            iconColor="text-amber-600 dark:text-amber-400"
            iconBg="bg-amber-50 dark:bg-amber-950/50"
          />
        </div>
      </div>

      {/* SECTION 3: SALARY & PAYMENT LEDGER STATS */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Financial & Salary Ledger Overview
          </h2>
          <button
            onClick={() => onNavigateToTab('salary')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            Open Full Ledger <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <StatCard
            id="stat-total-salary-due"
            title="Current Salary Dues"
            value={formatCurrency(stats.totalSalaryDue)}
            subtitle="For elapsed contract months"
            icon={DollarSign}
            iconColor="text-slate-700 dark:text-slate-300"
            iconBg="bg-slate-100 dark:bg-slate-800"
            onClick={() => onNavigateToTab('salary')}
          />
          <StatCard
            id="stat-total-paid"
            title="Total Paid Salary"
            value={formatCurrency(stats.totalPaid)}
            subtitle={`${Math.round((stats.totalPaid / (stats.totalSalaryDue || 1)) * 100)}% of current dues`}
            icon={CheckCircle2}
            iconColor="text-emerald-600 dark:text-emerald-400"
            iconBg="bg-emerald-50 dark:bg-emerald-950/50"
            onClick={() => onNavigateToTab('salary')}
          />
          <StatCard
            id="stat-total-pending"
            title="Current Pending"
            value={formatCurrency(stats.totalPendingPayment)}
            subtitle="Outstanding started dues"
            icon={Clock}
            iconColor="text-amber-600 dark:text-amber-400"
            iconBg="bg-amber-50 dark:bg-amber-950/50"
            onClick={() => onNavigateToTab('monthly_ledger')}
          />
          <StatCard
            id="stat-current-month-payments"
            title="Current Month Payments"
            value={formatCurrency(stats.currentMonthPayments)}
            subtitle="Paid in this month"
            icon={Calendar}
            iconColor="text-indigo-600 dark:text-indigo-400"
            iconBg="bg-indigo-50 dark:bg-indigo-950/50"
            onClick={() => onNavigateToTab('salary')}
          />
        </div>
      </div>

      {/* PERFORMANCE CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Trend Chart */}
        <div className="lg:col-span-2 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Social Performance Over Time
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tracking post engagement metrics across active campaigns
              </p>
            </div>

            {/* Metric Toggle */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setChartMetric('all')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  chartMetric === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border border-white/40 dark:border-white/5'
                }`}
              >
                All Metrics
              </button>
              <button
                onClick={() => setChartMetric('likes')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  chartMetric === 'likes'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'bg-white/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border border-white/40 dark:border-white/5'
                }`}
              >
                Likes
              </button>
              <button
                onClick={() => setChartMetric('retweets')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  chartMetric === 'retweets'
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'bg-white/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border border-white/40 dark:border-white/5'
                }`}
              >
                Retweets
              </button>
              <button
                onClick={() => setChartMetric('impressions')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  chartMetric === 'impressions'
                    ? 'bg-purple-500 text-white shadow-xs'
                    : 'bg-white/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border border-white/40 dark:border-white/5'
                }`}
              >
                Impressions
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            {chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <TrendingUp className="w-8 h-8 mb-2 opacity-30" />
                <p>No post performance data for this period</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorLikes" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorRetweets" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorImpressions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.85)',
                      backdropFilter: 'blur(12px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '16px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />

                  {(chartMetric === 'all' || chartMetric === 'impressions') && (
                    <Area
                      type="monotone"
                      dataKey="impressions"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorImpressions)"
                      name="Impressions"
                    />
                  )}
                  {(chartMetric === 'all' || chartMetric === 'likes') && (
                    <Area
                      type="monotone"
                      dataKey="likes"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorLikes)"
                      name="Likes"
                    />
                  )}
                  {(chartMetric === 'all' || chartMetric === 'retweets') && (
                    <Area
                      type="monotone"
                      dataKey="retweets"
                      stroke="#10b981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorRetweets)"
                      name="Retweets"
                    />
                  )}
                  {chartMetric === 'comments' && (
                    <Area
                      type="monotone"
                      dataKey="comments"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="#3b82f6"
                      name="Comments"
                    />
                  )}
                  {chartMetric === 'linkClicks' && (
                    <Area
                      type="monotone"
                      dataKey="linkClicks"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="#f59e0b"
                      name="Link Clicks"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Promoters Leaderboard */}
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Top Promoters
                </h3>
              </div>
              <button
                onClick={() => onNavigateToTab('promoters')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {topPromoters.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No promoters added yet</p>
              ) : (
                topPromoters.map((p, idx) => (
                  <div
                    key={p.promoterId}
                    onClick={() => onSelectPromoter(p.promoterId)}
                    className="p-3 rounded-2xl border border-white/60 dark:border-white/10 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs hover:bg-white/70 dark:hover:bg-slate-800/70 transition-all cursor-pointer flex items-center justify-between shadow-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-black text-xs flex items-center justify-center shrink-0 border border-indigo-500/20">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {p.postsCount} posts • {formatNumber(p.totalEngagement)} interactions
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(p.salary)}
                      </span>
                      <p className="text-[10px] text-slate-400">/mo</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/40 dark:border-white/10 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Ready to record new campaign data?
            </span>
            <button
              onClick={onOpenAddPost}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Log Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
