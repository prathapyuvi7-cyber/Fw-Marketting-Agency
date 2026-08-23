import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { FWLogo } from './FWLogo';
import {
  Sun,
  Moon,
  Shield,
  UserCheck,
  LogOut,
  Plus,
  TrendingUp,
  UserPlus,
  FileText,
  CreditCard,
  ChevronDown,
  Menu,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  onOpenAddPromoter: () => void;
  onOpenAddPost: () => void;
  onOpenAddPayment: () => void;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAddPromoter,
  onOpenAddPost,
  onOpenAddPayment,
  onToggleSidebar,
}) => {
  const { currentUser, userProfile, isAdmin, permissions, logout, quickLoginAs, loginWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [signingInGoogle, setSigningInGoogle] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setSigningInGoogle(true);
      await loginWithGoogle();
    } catch (e) {
      console.warn('Google login notice:', e);
    } finally {
      setSigningInGoogle(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-white/60 dark:border-white/10 shadow-xs transition-colors">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu Toggle & Brand */}
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              id="mobile-sidebar-toggle"
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="shrink-0 flex items-center justify-center">
              <FWLogo className="h-9 sm:h-10 md:h-11 w-auto object-contain shrink-0" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base md:text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  FW Marketing Agency
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 backdrop-blur-xs">
                  OFFICIAL
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-500 dark:text-slate-400 font-medium -mt-0.5">
                Promoters • Social Analytics • Salary Ledger
              </p>
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Add Dropdown */}
          <div className="relative">
            <button
              id="quick-add-btn"
              onClick={() => {
                setShowQuickMenu(!showQuickMenu);
                setShowProfileMenu(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/20 backdrop-blur-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Entry</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-75" />
            </button>

            {showQuickMenu && (
              <div
                className="absolute right-0 mt-2 w-52 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/60 dark:border-white/10 py-1.5 z-40 text-sm animate-in fade-in zoom-in-95 duration-100"
                onClick={() => setShowQuickMenu(false)}
              >
                {(isAdmin || permissions.canManagePromoters) && (
                  <button
                    id="quick-add-promoter"
                    onClick={onOpenAddPromoter}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 text-left font-medium transition-colors"
                  >
                    <UserPlus className="w-4 h-4 text-indigo-500" />
                    <span>Add Promoter</span>
                  </button>
                )}

                {(isAdmin || permissions.canManagePosts) && (
                  <button
                    id="quick-add-post"
                    onClick={onOpenAddPost}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 text-left font-medium transition-colors"
                  >
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <span>Add Social Post</span>
                  </button>
                )}

                {(isAdmin || permissions.canManagePayments) && (
                  <button
                    id="quick-add-payment"
                    onClick={onOpenAddPayment}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 text-left font-medium transition-colors"
                  >
                    <CreditCard className="w-4 h-4 text-amber-500" />
                    <span>Record Salary Payment</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Theme Toggle Button */}
          <button
            id="theme-toggle-btn"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 transition-colors"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" />}
          </button>

          {/* Role Badge & Profile Dropdown */}
          <div className="relative">
            <button
              id="user-profile-btn"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowQuickMenu(false);
              }}
              className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-white/60 dark:border-white/10 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs hover:bg-white/70 dark:hover:bg-slate-800/70 transition-all"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-slate-800 to-indigo-700 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                {userProfile?.name?.charAt(0) || 'A'}
              </div>
              <div className="hidden md:flex flex-col text-left">
                <span className="text-xs font-semibold text-slate-900 dark:text-white leading-tight max-w-[110px] truncate">
                  {userProfile?.name || 'User'}
                </span>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 capitalize">
                  {isAdmin ? 'Admin' : 'Staff'}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
            </button>

            {showProfileMenu && (
              <div
                className="absolute right-0 mt-2 w-64 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/60 dark:border-white/10 py-2 z-40 text-sm animate-in fade-in zoom-in-95 duration-100"
                onClick={() => setShowProfileMenu(false)}
              >
                <div className="px-4 py-2 border-b border-white/40 dark:border-white/10">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    {userProfile?.name || 'Logged User'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {userProfile?.email}
                  </p>
                  <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-slate-700 dark:text-slate-300 border border-indigo-500/20">
                    {isAdmin ? <Shield className="w-3 h-3 text-indigo-500" /> : <UserCheck className="w-3 h-3 text-emerald-500" />}
                    {isAdmin ? 'Admin Access' : 'Staff Access'}
                  </div>
                </div>

                {/* Google Sign-in / Connected Account */}
                <div className="p-2 border-b border-white/40 dark:border-white/10">
                  {currentUser ? (
                    <div className="px-2 py-1.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-medium truncate">Google Account Connected</span>
                    </div>
                  ) : (
                    <button
                      id="google-signin-btn"
                      onClick={handleGoogleLogin}
                      disabled={signingInGoogle}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>{signingInGoogle ? 'Signing in...' : 'Sign in with Google'}</span>
                    </button>
                  )}
                </div>

                {/* Quick Role Switcher for Testing / Demo */}
                <div className="px-3 py-2 border-b border-white/40 dark:border-white/10 bg-slate-50/40 dark:bg-slate-800/40">
                  <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                    Test Mode: Switch Role
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      id="switch-role-admin-btn"
                      onClick={() => quickLoginAs('admin')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                        isAdmin
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white/60 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border border-white/60 dark:border-white/10'
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      Admin
                    </button>
                    <button
                      id="switch-role-staff-btn"
                      onClick={() => quickLoginAs('staff')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                        !isAdmin
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white/60 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border border-white/60 dark:border-white/10'
                      }`}
                    >
                      <UserCheck className="w-3 h-3" />
                      Staff
                    </button>
                  </div>
                </div>

                <div className="p-1">
                  <button
                    id="signout-btn"
                    onClick={logout}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl text-left font-medium transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Reset / Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
