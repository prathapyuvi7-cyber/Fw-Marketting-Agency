import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { BrandingProvider } from './context/BrandingContext';
import { Promoter, Post, SalaryPayment } from './types';
import {
  subscribeToPromoters,
  subscribeToPosts,
  subscribeToPayments,
  savePromoter,
  deletePromoterDoc,
  savePost,
  deletePostDoc,
  saveSalaryPayment,
  deleteSalaryPaymentDoc,
  seedSampleData,
} from './services/db';

// Navigation & Layout Components
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { MobileNav } from './components/common/MobileNav';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { FWLogo } from './components/common/FWLogo';

// Feature Views
import { DashboardView } from './components/dashboard/DashboardView';
import { PromotersListView } from './components/promoters/PromotersListView';
import { PromoterDetailsView } from './components/promoters/PromoterDetailsView';
import { PostsListView } from './components/posts/PostsListView';
import { SalaryManagementView } from './components/salary/SalaryManagementView';
import { MonthlySalaryReportView } from './components/salary/MonthlySalaryReportView';
import { SettingsView } from './components/settings/SettingsView';

// Modals
import { PromoterModal } from './components/promoters/PromoterModal';
import { PostModal } from './components/posts/PostModal';
import { PaymentModal } from './components/salary/PaymentModal';

import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';

export type AppTab =
  | 'dashboard'
  | 'promoters'
  | 'promoter_details'
  | 'posts'
  | 'salary'
  | 'monthly_report'
  | 'settings';

function MainAppContent() {
  const { isAdmin, permissions } = useAuth();
  const { showToast } = useToast();

  // Navigation State
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedPromoterId, setSelectedPromoterId] = useState<string | null>(null);

  // Firestore Realtime Data State
  const [promoters, setPromoters] = useState<Promoter[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [payments, setPayments] = useState<SalaryPayment[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals & Dialogs State
  const [isPromoterModalOpen, setIsPromoterModalOpen] = useState(false);
  const [editingPromoter, setEditingPromoter] = useState<Promoter | null>(null);

  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [postDefaultPromoterId, setPostDefaultPromoterId] = useState<string | undefined>(undefined);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<SalaryPayment | null>(null);
  const [paymentDefaultPromoterId, setPaymentDefaultPromoterId] = useState<string | undefined>(undefined);

  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Subscribe to real-time collections from Firebase Firestore
  useEffect(() => {
    let unsubscribePromoters: () => void;
    let unsubscribePosts: () => void;
    let unsubscribePayments: () => void;

    // Safety timeout: ensure loading state resolves even if initial connection takes extra seconds or operates offline
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 3000);

    try {
      unsubscribePromoters = subscribeToPromoters(
        async (data) => {
          setPromoters(data);
          // If first load and empty, auto-seed with sample agency data
          if (data.length === 0) {
            try {
              await seedSampleData();
            } catch (e) {
              console.error('Initial seeding error', e);
            }
          }
          setLoading(false);
        },
        (err) => {
          console.warn('Promoters offline/subscription error:', err);
          setLoading(false);
        }
      );

      unsubscribePosts = subscribeToPosts(
        (data) => {
          setPosts(data);
        },
        (err) => {
          console.warn('Posts offline/subscription error:', err);
        }
      );

      unsubscribePayments = subscribeToPayments(
        (data) => {
          setPayments(data);
        },
        (err) => {
          console.warn('Payments offline/subscription error:', err);
        }
      );
    } catch (err) {
      console.error('Subscription setup failed', err);
      setLoading(false);
    }

    return () => {
      clearTimeout(safetyTimer);
      if (unsubscribePromoters) unsubscribePromoters();
      if (unsubscribePosts) unsubscribePosts();
      if (unsubscribePayments) unsubscribePayments();
    };
  }, []);

  // Handler for opening Promoter details
  const handleSelectPromoter = useCallback((promoterId: string) => {
    setSelectedPromoterId(promoterId);
    setActiveTab('promoter_details');
  }, []);

  // Promoter CRUD
  const handleSavePromoter = async (promoterData: Partial<Promoter>) => {
    try {
      await savePromoter(promoterData);
      showToast(
        promoterData.promoterId ? 'Promoter updated successfully' : 'Promoter created successfully',
        'success'
      );
      setIsPromoterModalOpen(false);
      setEditingPromoter(null);
    } catch (err: any) {
      showToast('Error saving promoter: ' + err.message, 'error');
    }
  };

  const handleDeletePromoter = (promoterId: string, name: string) => {
    if (!isAdmin && !permissions.canManagePromoters) {
      showToast('You do not have permission to delete promoters', 'error');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Promoter',
      message: `Are you sure you want to delete "${name}"? All associated posts and payment allocations will be retained or removed.`,
      onConfirm: async () => {
        try {
          await deletePromoterDoc(promoterId);
          showToast(`Promoter "${name}" deleted`, 'info');
          if (selectedPromoterId === promoterId) {
            setSelectedPromoterId(null);
            setActiveTab('promoters');
          }
        } catch (err: any) {
          showToast('Failed to delete promoter: ' + err.message, 'error');
        }
      },
    });
  };

  // Post CRUD
  const handleSavePost = async (postData: Partial<Post>) => {
    try {
      await savePost(postData);
      showToast(
        postData.postId ? 'Post metrics updated' : 'Social post logged successfully',
        'success'
      );
      setIsPostModalOpen(false);
      setEditingPost(null);
      setPostDefaultPromoterId(undefined);
    } catch (err: any) {
      showToast('Error saving post: ' + err.message, 'error');
    }
  };

  const handleDeletePost = (postId: string) => {
    if (!isAdmin && !permissions.canManagePosts) {
      showToast('You do not have permission to delete posts', 'error');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Post',
      message: 'Are you sure you want to delete this social post? Performance metrics will automatically re-aggregate.',
      onConfirm: async () => {
        try {
          await deletePostDoc(postId);
          showToast('Post removed successfully', 'info');
        } catch (err: any) {
          showToast('Failed to delete post: ' + err.message, 'error');
        }
      },
    });
  };

  // Payment CRUD
  const handleSavePayment = async (paymentData: Partial<SalaryPayment>) => {
    try {
      await saveSalaryPayment(paymentData);
      showToast(
        paymentData.paymentId ? 'Payment transaction updated' : 'Salary payment disbursed successfully',
        'success'
      );
      setIsPaymentModalOpen(false);
      setEditingPayment(null);
      setPaymentDefaultPromoterId(undefined);
    } catch (err: any) {
      showToast('Error saving payment: ' + err.message, 'error');
    }
  };

  const handleDeletePayment = (paymentId: string) => {
    if (!isAdmin && !permissions.canManagePayments) {
      showToast('You do not have permission to delete payments', 'error');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Payment Transaction',
      message: 'Are you sure you want to delete this payment record? Monthly salary dues will automatically revert to pending.',
      onConfirm: async () => {
        try {
          await deleteSalaryPaymentDoc(paymentId);
          showToast('Payment record removed', 'info');
        } catch (err: any) {
          showToast('Failed to delete payment: ' + err.message, 'error');
        }
      },
    });
  };

  // Currently selected promoter entity for details view
  const currentPromoter = useMemo(() => {
    if (!selectedPromoterId) return null;
    return promoters.find((p) => p.promoterId === selectedPromoterId) || null;
  }, [promoters, selectedPromoterId]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100/90 via-indigo-50/40 to-slate-200/70 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/40 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200 relative overflow-x-hidden">
      {/* Ambient Frosted Glass Glow Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-indigo-500/15 dark:bg-indigo-600/20 blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-purple-500/10 dark:bg-purple-600/15 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-sky-500/10 dark:bg-sky-600/15 blur-3xl" />
      </div>

      {/* Top Navbar */}
      <div className="relative z-30">
        <Navbar
          onOpenAddPromoter={() => {
            setEditingPromoter(null);
            setIsPromoterModalOpen(true);
          }}
          onOpenAddPost={() => {
            setEditingPost(null);
            setPostDefaultPromoterId(undefined);
            setIsPostModalOpen(true);
          }}
          onOpenAddPayment={() => {
            setEditingPayment(null);
            setPaymentDefaultPromoterId(undefined);
            setIsPaymentModalOpen(true);
          }}
        />
      </div>

      <div className="relative z-10 flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        {/* Desktop Sidebar */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0">
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center space-y-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-3xl border border-white/60 dark:border-white/10 shadow-sm p-8 text-center">
              <FWLogo className="h-16 w-auto object-contain animate-pulse drop-shadow-md" />
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <Loader2 className="w-5 h-5 animate-spin" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Connecting to FW Marketing Agency Cloud...
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* DASHBOARD VIEW */}
              {activeTab === 'dashboard' && (
                <DashboardView
                  promoters={promoters}
                  posts={posts}
                  payments={payments}
                  onSelectPromoter={handleSelectPromoter}
                  onOpenAddPromoter={() => {
                    setEditingPromoter(null);
                    setIsPromoterModalOpen(true);
                  }}
                  onOpenAddPost={() => {
                    setEditingPost(null);
                    setPostDefaultPromoterId(undefined);
                    setIsPostModalOpen(true);
                  }}
                  onOpenAddPayment={() => {
                    setEditingPayment(null);
                    setPaymentDefaultPromoterId(undefined);
                    setIsPaymentModalOpen(true);
                  }}
                  onNavigateToTab={(tab) => setActiveTab(tab as AppTab)}
                />
              )}

              {/* PROMOTERS LIST VIEW */}
              {activeTab === 'promoters' && (
                <PromotersListView
                  promoters={promoters}
                  posts={posts}
                  payments={payments}
                  onSelectPromoter={handleSelectPromoter}
                  onOpenAddPromoter={() => {
                    setEditingPromoter(null);
                    setIsPromoterModalOpen(true);
                  }}
                  onOpenEditPromoter={(promoter) => {
                    setEditingPromoter(promoter);
                    setIsPromoterModalOpen(true);
                  }}
                  onDeletePromoter={handleDeletePromoter}
                  onOpenAddPostForPromoter={(promoterId) => {
                    setEditingPost(null);
                    setPostDefaultPromoterId(promoterId);
                    setIsPostModalOpen(true);
                  }}
                  onOpenAddPaymentForPromoter={(promoterId) => {
                    setEditingPayment(null);
                    setPaymentDefaultPromoterId(promoterId);
                    setIsPaymentModalOpen(true);
                  }}
                />
              )}

              {/* PROMOTER DETAILS VIEW */}
              {activeTab === 'promoter_details' && (
                currentPromoter ? (
                  <PromoterDetailsView
                    promoter={currentPromoter}
                    posts={posts}
                    payments={payments}
                    onBack={() => setActiveTab('promoters')}
                    onOpenAddPost={() => {
                      setEditingPost(null);
                      setPostDefaultPromoterId(currentPromoter.promoterId);
                      setIsPostModalOpen(true);
                    }}
                    onOpenEditPost={(post) => {
                      setEditingPost(post);
                      setIsPostModalOpen(true);
                    }}
                    onDeletePost={handleDeletePost}
                    onOpenAddPayment={() => {
                      setEditingPayment(null);
                      setPaymentDefaultPromoterId(currentPromoter.promoterId);
                      setIsPaymentModalOpen(true);
                    }}
                    onOpenEditPayment={(payment) => {
                      setEditingPayment(payment);
                      setIsPaymentModalOpen(true);
                    }}
                    onDeletePayment={handleDeletePayment}
                    onOpenEditPromoter={(promoter) => {
                      setEditingPromoter(promoter);
                      setIsPromoterModalOpen(true);
                    }}
                  />
                ) : (
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
                    <p className="text-sm text-slate-500 mb-3">Promoter profile not found or was removed.</p>
                    <button
                      onClick={() => setActiveTab('promoters')}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold text-xs"
                    >
                      Back to Promoters Roster
                    </button>
                  </div>
                )
              )}

              {/* POSTS & ENGAGEMENT VIEW */}
              {activeTab === 'posts' && (
                <PostsListView
                  posts={posts}
                  promoters={promoters}
                  onOpenAddPost={() => {
                    setEditingPost(null);
                    setPostDefaultPromoterId(undefined);
                    setIsPostModalOpen(true);
                  }}
                  onOpenEditPost={(post) => {
                    setEditingPost(post);
                    setIsPostModalOpen(true);
                  }}
                  onDeletePost={handleDeletePost}
                  onSelectPromoter={handleSelectPromoter}
                />
              )}

              {/* SALARY & PAYMENT LEDGER VIEW */}
              {activeTab === 'salary' && (
                <SalaryManagementView
                  payments={payments}
                  promoters={promoters}
                  onOpenAddPayment={() => {
                    setEditingPayment(null);
                    setPaymentDefaultPromoterId(undefined);
                    setIsPaymentModalOpen(true);
                  }}
                  onOpenEditPayment={(payment) => {
                    setEditingPayment(payment);
                    setIsPaymentModalOpen(true);
                  }}
                  onDeletePayment={handleDeletePayment}
                  onSelectPromoter={handleSelectPromoter}
                  onNavigateToMonthlyLedger={() => setActiveTab('monthly_report')}
                />
              )}

              {/* MONTHLY SALARY REPORT VIEW */}
              {activeTab === 'monthly_report' && (
                <MonthlySalaryReportView
                  promoters={promoters}
                  payments={payments}
                  onSelectPromoter={handleSelectPromoter}
                />
              )}

              {/* SETTINGS VIEW */}
              {activeTab === 'settings' && (
                <SettingsView />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab as AppTab)}
      />

      {/* MODALS */}
      <PromoterModal
        isOpen={isPromoterModalOpen}
        onClose={() => {
          setIsPromoterModalOpen(false);
          setEditingPromoter(null);
        }}
        onSave={handleSavePromoter}
        initialData={editingPromoter}
      />

      <PostModal
        isOpen={isPostModalOpen}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingPost(null);
          setPostDefaultPromoterId(undefined);
        }}
        onSave={handleSavePost}
        promoters={promoters}
        defaultPromoterId={postDefaultPromoterId}
        initialData={editingPost}
      />

      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setEditingPayment(null);
          setPaymentDefaultPromoterId(undefined);
        }}
        onSave={handleSavePayment}
        promoters={promoters}
        defaultPromoterId={paymentDefaultPromoterId}
        initialData={editingPayment}
      />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrandingProvider>
            <MainAppContent />
          </BrandingProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
