import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Post, Promoter, PostPlatform } from '../../types';
import { addPost, updatePost } from '../../services/db';
import { useToast } from '../../context/ToastContext';
import {
  Calendar,
  Link as LinkIcon,
  Heart,
  Repeat2,
  MessageCircle,
  Eye,
  MousePointerClick,
  MessageSquare,
  Twitter,
  Send,
  User,
} from 'lucide-react';

interface PostModalProps {
  isOpen: boolean;
  onClose: () => void;
  postToEdit?: Post | null;
  promoters: Promoter[];
  defaultPromoterId?: string;
}

export const PostModal: React.FC<PostModalProps> = ({
  isOpen,
  onClose,
  postToEdit,
  promoters,
  defaultPromoterId,
}) => {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  const [promoterId, setPromoterId] = useState('');
  const [postDate, setPostDate] = useState(todayStr);
  const [platform, setPlatform] = useState<PostPlatform>('twitter');
  const [postLink, setPostLink] = useState('');
  const [likes, setLikes] = useState<number | string>(0);
  const [retweets, setRetweets] = useState<number | string>(0);
  const [comments, setComments] = useState<number | string>(0);
  const [impressions, setImpressions] = useState<number | string>(0);
  const [linkClicks, setLinkClicks] = useState<number | string>(0);
  const [updateDate, setUpdateDate] = useState(todayStr);
  const [remarks, setRemarks] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (postToEdit) {
      setPromoterId(postToEdit.promoterId);
      setPostDate(postToEdit.postDate || todayStr);
      setPlatform(postToEdit.platform || 'twitter');
      setPostLink(postToEdit.postLink || '');
      setLikes(postToEdit.likes ?? 0);
      setRetweets(postToEdit.retweets ?? 0);
      setComments(postToEdit.comments ?? 0);
      setImpressions(postToEdit.impressions ?? 0);
      setLinkClicks(postToEdit.linkClicks ?? 0);
      setUpdateDate(postToEdit.updateDate || todayStr);
      setRemarks(postToEdit.remarks || '');
    } else {
      setPromoterId(defaultPromoterId || (promoters.length > 0 ? promoters[0].promoterId : ''));
      setPostDate(todayStr);
      setPlatform('twitter');
      setPostLink('');
      setLikes(0);
      setRetweets(0);
      setComments(0);
      setImpressions(0);
      setLinkClicks(0);
      setUpdateDate(todayStr);
      setRemarks('');
    }
    setErrors({});
  }, [postToEdit, isOpen, defaultPromoterId, promoters]);

  // When platform changes to Telegram, reset retweets to 0
  const handlePlatformChange = (p: PostPlatform) => {
    setPlatform(p);
    if (p === 'telegram') {
      setRetweets(0);
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!promoterId) errs.promoterId = 'Please select a promoter';
    if (!postDate) errs.postDate = 'Post date is required';
    if (!postLink.trim()) {
      errs.postLink = 'Post URL is required';
    } else if (!postLink.startsWith('http://') && !postLink.startsWith('https://')) {
      errs.postLink = 'URL must start with https:// or http://';
    }
    if (Number(likes) < 0) errs.likes = 'Likes cannot be negative';
    if (Number(retweets) < 0) errs.retweets = 'Retweets cannot be negative';
    if (Number(comments) < 0) errs.comments = 'Comments cannot be negative';
    if (Number(impressions) < 0) errs.impressions = 'Impressions cannot be negative';
    if (Number(linkClicks) < 0) errs.linkClicks = 'Link clicks cannot be negative';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please fix the errors before saving', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const selectedPromoter = promoters.find((p) => p.promoterId === promoterId);
      const postData = {
        promoterId,
        promoterName: selectedPromoter?.name || 'Promoter',
        postDate,
        platform,
        postLink: postLink.trim(),
        likes: Number(likes) || 0,
        retweets: platform === 'telegram' ? 0 : Number(retweets) || 0,
        comments: Number(comments) || 0,
        impressions: Number(impressions) || 0,
        linkClicks: Number(linkClicks) || 0,
        updateDate,
        remarks: remarks.trim(),
      };

      if (postToEdit) {
        await updatePost(postToEdit.postId, postData);
        showToast('Social post performance updated successfully', 'success');
      } else {
        await addPost(postData);
        showToast('New social post tracked and statistics updated', 'success');
      }
      onClose();
    } catch (err: any) {
      console.error('Error saving post:', err);
      showToast(`Error: ${err?.message || 'Failed to save post'}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      id="post-modal"
      isOpen={isOpen}
      onClose={onClose}
      title={postToEdit ? 'Edit Post & Performance Metrics' : 'Add Social Media Post'}
      subtitle="Log promotional links, viral statistics, and engagement performance"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Promoter & Platform Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Assigned Promoter *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                id="post-promoter-select"
                value={promoterId}
                onChange={(e) => setPromoterId(e.target.value)}
                disabled={!!defaultPromoterId && !postToEdit}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">Select a promoter...</option>
                {promoters.map((p) => (
                  <option key={p.promoterId} value={p.promoterId}>
                    {p.name} ({p.status})
                  </option>
                ))}
              </select>
            </div>
            {errors.promoterId && <p className="text-xs text-rose-500 mt-1">{errors.promoterId}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Social Platform *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="platform-twitter-btn"
                onClick={() => handlePlatformChange('twitter')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  platform === 'twitter'
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                    : 'bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Twitter className="w-3.5 h-3.5" />
                Twitter / X
              </button>
              <button
                type="button"
                id="platform-telegram-btn"
                onClick={() => handlePlatformChange('telegram')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  platform === 'telegram'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                Telegram
              </button>
            </div>
          </div>
        </div>

        {/* Post Link */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Live Post URL / Link *
          </label>
          <div className="relative">
            <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="post-link-input"
              type="url"
              value={postLink}
              onChange={(e) => setPostLink(e.target.value)}
              placeholder="https://twitter.com/user/status/123456789 or https://t.me/channel/123"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          {errors.postLink && <p className="text-xs text-rose-500 mt-1">{errors.postLink}</p>}
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Post Publication Date *
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="post-date-input"
                type="date"
                value={postDate}
                onChange={(e) => setPostDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            {errors.postDate && <p className="text-xs text-rose-500 mt-1">{errors.postDate}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Metrics Last Updated Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="post-update-date-input"
                type="date"
                value={updateDate}
                onChange={(e) => setUpdateDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Metric Inputs Grid */}
        <div className="p-4 rounded-3xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Performance Metrics & Engagement Counts
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {/* Likes */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-500" />
                Likes
              </label>
              <input
                id="post-likes-input"
                type="number"
                min="0"
                value={likes}
                onChange={(e) => setLikes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Retweets */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Repeat2 className="w-3.5 h-3.5 text-emerald-500" />
                Retweets
              </label>
              <input
                id="post-retweets-input"
                type="number"
                min="0"
                value={platform === 'telegram' ? 0 : retweets}
                onChange={(e) => setRetweets(e.target.value)}
                disabled={platform === 'telegram'}
                className="w-full px-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500 disabled:opacity-40"
              />
            </div>

            {/* Comments */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-blue-500" />
                Comments
              </label>
              <input
                id="post-comments-input"
                type="number"
                min="0"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Impressions */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-indigo-500" />
                Impressions
              </label>
              <input
                id="post-impressions-input"
                type="number"
                min="0"
                value={impressions}
                onChange={(e) => setImpressions(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Link Clicks */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <MousePointerClick className="w-3.5 h-3.5 text-purple-500" />
                Link Clicks
              </label>
              <input
                id="post-linkclicks-input"
                type="number"
                min="0"
                value={linkClicks}
                onChange={(e) => setLinkClicks(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs text-slate-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Remarks & Content Highlights
          </label>
          <div className="relative">
            <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <textarea
              id="post-remarks-input"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Highlighted partnership teaser, pinned to channel, custom infographic..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xs text-slate-900 dark:text-white text-sm focus:bg-white/95 dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/40 dark:border-white/10">
          <button
            id="post-cancel-btn"
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40 rounded-2xl transition-colors"
          >
            Cancel
          </button>
          <button
            id="post-submit-btn"
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 transition-all disabled:opacity-50"
          >
            {submitting ? 'Saving...' : postToEdit ? 'Update Post Metrics' : 'Save Post'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
