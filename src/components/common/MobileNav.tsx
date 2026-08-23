import React from 'react';
import { LayoutDashboard, Users, TrendingUp, CreditCard, FileSpreadsheet, Settings } from 'lucide-react';
import { NavTab } from './Sidebar';
import { useAuth } from '../../context/AuthContext';

interface MobileNavProps {
  currentTab?: NavTab | string;
  activeTab?: NavTab | string;
  onSelectTab?: (tab: any) => void;
  setActiveTab?: (tab: any) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentTab,
  activeTab,
  onSelectTab,
  setActiveTab,
}) => {
  const { isAdmin, permissions } = useAuth();
  const selectedTab = currentTab || activeTab || 'dashboard';
  const handleSelect = onSelectTab || setActiveTab || (() => {});

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, allowed: true },
    { id: 'promoters', label: 'Promoters', icon: Users, allowed: true },
    { id: 'posts', label: 'Posts', icon: TrendingUp, allowed: true },
    { id: 'salary', label: 'Salary', icon: CreditCard, allowed: true },
    { id: 'monthly_report', label: 'Reports', icon: FileSpreadsheet, allowed: true },
    { id: 'settings', label: 'Settings', icon: Settings, allowed: isAdmin || permissions.canManageSettings },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border-t border-white/60 dark:border-white/10 px-2 py-1.5 flex items-center justify-around shadow-lg shadow-black/5">
      {tabs
        .filter((tab) => tab.allowed)
        .map((tab) => {
          const Icon = tab.icon;
          const isActive =
            selectedTab === tab.id ||
            (tab.id === 'promoters' && selectedTab === 'promoter_details') ||
            (tab.id === 'monthly_report' && (selectedTab === 'monthly_ledger' || selectedTab === 'reports'));

          return (
            <button
              key={tab.id}
              id={`mobile-nav-${tab.id}`}
              onClick={() => handleSelect(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
              <span className="text-[10px] mt-0.5">{tab.label}</span>
            </button>
          );
        })}
    </nav>
  );
};

