import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  CreditCard,
  FileSpreadsheet,
  BarChart3,
  Settings,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'promoters'
  | 'promoter_details'
  | 'posts'
  | 'salary'
  | 'monthly_ledger'
  | 'monthly_report'
  | 'reports'
  | 'settings';

interface SidebarProps {
  activeTab?: any;
  setActiveTab?: (tab: any) => void;
  currentTab?: NavTab;
  onSelectTab?: (tab: NavTab) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { isAdmin, permissions } = useAuth();

  const selectedTab = currentTab || activeTab || 'dashboard';
  const handleSelect = onSelectTab || setActiveTab || (() => {});

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      allowed: true,
    },
    {
      id: 'promoters',
      label: 'Promoters',
      icon: Users,
      allowed: true,
    },
    {
      id: 'posts',
      label: 'Posts & Performance',
      icon: TrendingUp,
      allowed: true,
    },
    {
      id: 'salary',
      label: 'Salary & Payments',
      icon: CreditCard,
      allowed: true,
    },
    {
      id: 'monthly_report',
      label: 'Monthly Salary Report',
      icon: FileSpreadsheet,
      allowed: true,
    },
    {
      id: 'reports',
      label: 'Analytics & Reports',
      icon: BarChart3,
      allowed: isAdmin || permissions.canViewReports,
      restricted: !isAdmin && !permissions.canViewReports,
    },
    {
      id: 'settings',
      label: 'Settings & Staff',
      icon: Settings,
      allowed: isAdmin || permissions.canManageSettings,
      restricted: !isAdmin && !permissions.canManageSettings,
    },
  ];

  const handleNavClick = (tab: any, allowed: boolean) => {
    if (!allowed) return;
    const targetTab = tab === 'reports' ? 'monthly_report' : tab;
    handleSelect(targetTab);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`w-64 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/60 dark:border-white/10 rounded-3xl shadow-sm flex flex-col justify-between transition-all shrink-0 hidden lg:flex`}
      >
        <div className="p-4 space-y-6 overflow-y-auto">
          {/* Section: Main Menu */}
          <div>
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Main Navigation
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  selectedTab === item.id ||
                  (item.id === 'promoters' && selectedTab === 'promoter_details') ||
                  (item.id === 'monthly_report' && selectedTab === 'monthly_ledger');

                return (
                  <button
                    key={item.id}
                    id={`nav-${item.id}`}
                    disabled={!item.allowed}
                    onClick={() => handleNavClick(item.id, item.allowed)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all text-left ${
                      isActive
                        ? 'bg-indigo-600/90 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/20 backdrop-blur-xs font-semibold'
                        : item.allowed
                        ? 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/50'
                        : 'text-slate-400 dark:text-slate-600 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 ${
                          isActive
                            ? 'text-white'
                            : item.allowed
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-slate-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </div>

                    {item.restricted && (
                      <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        Admin
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Agency Info Card */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-blue-500/5 dark:from-indigo-950/40 dark:to-slate-800/40 backdrop-blur-sm border border-indigo-500/20 dark:border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Live Auto-Ledger
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Payments dynamically cascade across chronological deal months without duplicates.
            </p>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-white/40 dark:border-white/10 text-xs text-slate-400 flex items-center justify-between">
          <span>v2.5 Android Edition</span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">FW Agency</span>
        </div>
      </aside>
    </>
  );
};
