import React, { useState, useMemo } from 'react';
import { Post, Promoter } from '../../types';
import { formatNumber, calculatePerformanceMetrics } from '../../utils/calculations';
import { useAuth } from '../../context/AuthContext';
import {
  TrendingUp,
  Search,
  Plus,
  Filter,
  ExternalLink,
  Twitter,
  Send,
  Edit2,
  Trash2,
  Calendar,
  Heart,
  Repeat2,
  MessageCircle,
  Eye,
  MousePointerClick,
  User,
} from 'lucide-react';

interface PostsListViewProps {
  posts: Post[];
  promoters: Promoter[];
  onOpenAddPost: () => void;
  onOpenEditPost: (post: Post) => void;
  onDeletePost: (postId: string) => void;
  onSelectPromoter: (promoterId: string) => void;
}

export const PostsListView: React.FC<PostsListViewProps> = ({
  posts,
  promoters,
  onOpenAddPost,
  onOpenEditPost,
  onDeletePost,
  onSelectPromoter,
}) => {
  const { isAdmin, permissions } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'twitter' | 'telegram'>('all');
  const [promoterFilter, setPromoterFilter] = useState<string>('all');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch =
        post.postLink.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (post.remarks && post.remarks.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (post.promoterName && post.promoterName.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesPlatform = platformFilter === 'all' || post.platform === platformFilter;
      const matchesPromoter = promoterFilter === 'all' || post.promoterId === promoterFilter;
      const matchesStartDate = !startDateFilter || post.postDate >= startDateFilter;
      const matchesEndDate = !endDateFilter || post.postDate <= endDateFilter;

      return matchesSearch && matchesPlatform && matchesPromoter && matchesStartDate && matchesEndDate;
    });
  }, [posts, searchQuery, platformFilter, promoterFilter, startDateFilter, endDateFilter]);

  const metrics = useMemo(() => {
    return calculatePerformanceMetrics(filteredPosts);
  }, [filteredPosts]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Posts & Campaign Analytics
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Log and monitor live marketing posts across Twitter and Telegram channels
          </p>
        </div>

        {(isAdmin || permissions.canManagePosts) && (
          <button
            id="add-post-top-btn"
            onClick={onOpenAddPost}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 backdrop-blur-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Post</span>
          </button>
        )}
      </div>

      {/* Aggregate Mini-Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Posts</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white">{filteredPosts.length}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-rose-500">Likes</p>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400">{formatNumber(metrics.likes.total)}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-emerald-500">Retweets</p>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{formatNumber(metrics.retweets.total)}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-blue-500">Comments</p>
          <p className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{formatNumber(metrics.comments.total)}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-purple-500">Impressions</p>
          <p className="text-xl font-extrabold text-purple-600 dark:text-purple-400">{formatNumber(metrics.impressions.total)}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-amber-500">Link Clicks</p>
          <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400">{formatNumber(metrics.linkClicks.total)}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-4 rounded-2xl border border-white/60 dark:border-white/10 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search URL or notes..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>

          {/* Promoter Select */}
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={promoterFilter}
              onChange={(e) => setPromoterFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/40 backdrop-blur-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Promoters ({promoters.length})</option>
              {promoters.map((p) => (
                <option key={p.promoterId} value={p.promoterId}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Platform Filter */}
          <div className="flex items-center gap-1 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 p-1 rounded-xl text-xs">
            <button
              onClick={() => setPlatformFilter('all')}
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                platformFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setPlatformFilter('twitter')}
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                platformFilter === 'twitter'
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Twitter
            </button>
            <button
              onClick={() => setPlatformFilter('telegram')}
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                platformFilter === 'telegram'
                  ? 'bg-blue-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Telegram
            </button>
          </div>

          {/* Reset Filters */}
          <button
            onClick={() => {
              setSearchQuery('');
              setPlatformFilter('all');
              setPromoterFilter('all');
              setStartDateFilter('');
              setEndDateFilter('');
            }}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-white/40 hover:bg-white/70 dark:bg-slate-800/40 dark:hover:bg-slate-700/60 border border-white/60 dark:border-white/10 backdrop-blur-xs text-slate-600 dark:text-slate-300 transition-all"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Posts Table */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 p-12 text-center shadow-sm">
          <TrendingUp className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No posts match your filters</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Try adjusting your search criteria or log a new marketing post.
          </p>
          {(isAdmin || permissions.canManagePosts) && (
            <button
              onClick={onOpenAddPost}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" /> Add Post
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-500 dark:text-slate-400 uppercase font-bold border-b border-white/40 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Promoter</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Link</th>
                  <th className="px-4 py-3 text-right">Likes</th>
                  <th className="px-4 py-3 text-right">Retweets</th>
                  <th className="px-4 py-3 text-right">Comments</th>
                  <th className="px-4 py-3 text-right">Impressions</th>
                  <th className="px-4 py-3 text-right">Clicks</th>
                  <th className="px-4 py-3">Remarks</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 dark:divide-white/5 font-medium">
                {filteredPosts.map((post) => (
                  <tr
                    key={post.postId}
                    className="hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {post.postDate}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        onClick={() => onSelectPromoter(post.promoterId)}
                        className="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {post.promoterName || 'Promoter'}
                      </button>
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

                    <td className="px-4 py-3 max-w-[160px] truncate">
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

                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-[140px] truncate">
                      {post.remarks || '-'}
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {(isAdmin || permissions.canManagePosts) && (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onOpenEditPost(post)}
                            className="p-1 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeletePost(post.postId)}
                            className="p-1 rounded-lg text-rose-600 hover:bg-rose-500/10"
                            title="Delete"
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
