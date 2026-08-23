import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { useBranding } from '../../context/BrandingContext';
import { seedSampleData, clearAllData } from '../../services/db';
import { validateLogoFile, formatBytes, DEFAULT_LOGO_URL } from '../../services/storage';
import { FWLogo } from '../common/FWLogo';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  Settings,
  Shield,
  Moon,
  Sun,
  Database,
  RefreshCw,
  Trash2,
  Building,
  Key,
  UserCheck,
  UploadCloud,
  Image as ImageIcon,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Lock,
  X,
  FileCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface SettingsViewProps {
  onRefreshData?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onRefreshData }) => {
  const { user, userProfile, role, permissions, updatePermissions, quickLoginAs, isAdmin, loginWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const {
    branding,
    primaryLogoUrl,
    isUploading,
    uploadProgress,
    uploadLogo,
    uploadOfficialLogo,
    removeLogo,
  } = useBranding();

  // Database operations state
  const [isSeeding, setIsSeeding] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // File picker / Staging state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [fileValidationError, setFileValidationError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Revoke object URL on unmount or file change to prevent memory leaks
  useEffect(() => {
    return () => {
      if (selectedPreviewUrl) {
        URL.revokeObjectURL(selectedPreviewUrl);
      }
    };
  }, [selectedPreviewUrl]);

  const handleStageFile = (file: File) => {
    if (!isAdmin) {
      showToast('Admin privileges required to upload or change agency logos', 'error');
      return;
    }

    const validation = validateLogoFile(file);
    if (!validation.valid) {
      setFileValidationError(validation.error || 'Invalid file');
      showToast(validation.error || 'Invalid file', 'error');
      return;
    }

    setFileValidationError(null);
    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setSelectedPreviewUrl(objectUrl);
    showToast(`Selected "${file.name}". Ready to upload to Firebase Storage.`, 'info');
  };

  const handleClearSelectedFile = () => {
    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
    }
    setSelectedFile(null);
    setSelectedPreviewUrl(null);
    setFileValidationError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleStageFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleStageFile(file);
    }
  };

  // Upload the currently staged file to Firebase Storage
  const handleUploadSelectedToStorage = async () => {
    if (!isAdmin) {
      showToast('Admin privileges required to upload branding assets', 'error');
      return;
    }

    if (!selectedFile) {
      showToast('Please select a logo image first.', 'error');
      return;
    }

    try {
      const userIdentifier = userProfile?.email || user?.email || userProfile?.name || 'Admin';
      await uploadLogo(selectedFile, {
        userEmail: userIdentifier,
      });

      showToast('Logo uploaded successfully to Firebase Storage and activated as primary logo!', 'success');
      handleClearSelectedFile();
    } catch (err: any) {
      const errMsg = err?.message || 'Upload failed';
      showToast(`Upload failed: ${errMsg}`, 'error');
    }
  };

  // Upload official bundled logo to Firebase Storage
  const handleUploadOfficialToStorage = async () => {
    if (!isAdmin) {
      showToast('Admin privileges required to upload branding assets', 'error');
      return;
    }

    // If user already staged a custom file, upload that file instead
    if (selectedFile) {
      await handleUploadSelectedToStorage();
      return;
    }

    try {
      const userIdentifier = userProfile?.email || user?.email || userProfile?.name || 'Admin';
      await uploadOfficialLogo(userIdentifier);
      showToast('Official FW Marketing Agency logo uploaded to Firebase Storage and set as primary logo!', 'success');
    } catch (err: any) {
      const errMsg = err?.message || 'Upload failed';
      showToast(`Failed to upload official logo to Firebase Storage: ${errMsg}`, 'error');
    }
  };

  // Copy active logo URL to clipboard
  const handleCopyUrl = async () => {
    const urlToCopy = primaryLogoUrl || branding.primaryLogoUrl || branding.logoUrl;
    if (urlToCopy) {
      try {
        await navigator.clipboard.writeText(urlToCopy);
        setCopiedUrl(true);
        showToast('Logo download URL copied to clipboard!', 'info');
        setTimeout(() => setCopiedUrl(false), 2000);
      } catch {
        showToast('Could not copy to clipboard', 'info');
      }
    }
  };

  // Reset custom logo back to bundled default
  const handleConfirmResetLogo = async () => {
    if (!isAdmin) {
      showToast('Admin privileges required to remove branding assets', 'error');
      return;
    }

    try {
      const userIdentifier = userProfile?.email || user?.email || userProfile?.name || 'Admin';
      await removeLogo(userIdentifier);
      showToast('Custom logo removed. Default official FW logo restored.', 'info');
    } catch (err: any) {
      showToast('Failed to reset logo: ' + (err.message || err), 'error');
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsSigningIn(true);
      await loginWithGoogle();
      showToast('Signed in with Google successfully!', 'success');
    } catch (e: any) {
      showToast('Google Sign-in: ' + (e.message || 'Operation canceled'), 'info');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePermissionToggle = async (key: keyof typeof permissions) => {
    if (!isAdmin) {
      showToast('Only Admins can modify staff permissions', 'error');
      return;
    }
    const updated = {
      ...permissions,
      [key]: !permissions[key],
    };
    await updatePermissions(updated);
    showToast('Permission settings saved', 'success');
  };

  const handleSeedData = async () => {
    try {
      setIsSeeding(true);
      await seedSampleData();
      showToast('Sample marketing agency data seeded successfully!', 'success');
      if (onRefreshData) onRefreshData();
    } catch (err: any) {
      showToast('Failed to seed data: ' + err.message, 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleClearData = async () => {
    if (!isAdmin) {
      showToast('Only Admins can reset the database', 'error');
      return;
    }
    if (
      window.confirm(
        'Are you sure you want to clear all promoters, posts, and payment data? This cannot be undone.'
      )
    ) {
      try {
        setIsClearing(true);
        await clearAllData();
        showToast('All database records cleared', 'success');
        if (onRefreshData) onRefreshData();
      } catch (err: any) {
        showToast('Failed to clear database: ' + err.message, 'error');
      } finally {
        setIsClearing(false);
      }
    }
  };

  const isCustomLogoActive =
    branding.logoType === 'firebase_storage' ||
    (branding.logoStoragePath && branding.logoStoragePath.length > 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-5 sm:p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Agency Settings & Brand Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Live Firebase Storage branding assets, role-based access control, and database governance
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: User Session, RBAC Matrix & Agency Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active User Session Card */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Active User Session
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Logged in as <strong className="text-slate-900 dark:text-white">{userProfile?.name || user?.displayName || 'Agency Admin'}</strong> ({userProfile?.email || user?.email || 'admin@fwmarketing.com'})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!user && (
                  <button
                    id="settings-google-signin-btn"
                    onClick={handleGoogleSignIn}
                    disabled={isSigningIn}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-xs"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                )}
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                    role === 'admin'
                      ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20'
                      : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                  }`}
                >
                  Role: {role}
                </span>
              </div>
            </div>

            {/* Quick Demo Switcher */}
            <div className="pt-3 border-t border-white/40 dark:border-white/10 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                Test Role Switcher:
              </span>
              <div className="flex items-center gap-2">
                <button
                  id="settings-role-admin-btn"
                  onClick={() => {
                    quickLoginAs('admin');
                    showToast('Switched to Admin role (Full Access)', 'info');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    role === 'admin'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                      : 'bg-white/40 hover:bg-white/70 dark:bg-slate-800/40 dark:hover:bg-slate-700/60 border border-white/60 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Admin Mode (Full Access)
                </button>
                <button
                  id="settings-role-staff-btn"
                  onClick={() => {
                    quickLoginAs('staff');
                    showToast('Switched to Staff role (Restricted)', 'info');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    role === 'staff'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                      : 'bg-white/40 hover:bg-white/70 dark:bg-slate-800/40 dark:hover:bg-slate-700/60 border border-white/60 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Staff Mode (RBAC Restricted)
                </button>
              </div>
            </div>
          </div>

          {/* Role-Based Access Control (RBAC) Matrix */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Staff / User Permission Matrix
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Admins have unrestricted global access. Configure operational privileges for Staff users below:
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    View Agency Dashboard & KPI Charts
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allows viewing aggregate promoter analytics and financial totals
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.canViewDashboard}
                  onChange={() => handlePermissionToggle('canViewDashboard')}
                  disabled={!isAdmin}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Manage Promoters (Add, Edit, Delete)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allows creating new talent records and editing contracts
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.canManagePromoters}
                  onChange={() => handlePermissionToggle('canManagePromoters')}
                  disabled={!isAdmin}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Manage Social Media Posts
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allows logging engagement metrics, retweets, and post URLs
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.canManagePosts}
                  onChange={() => handlePermissionToggle('canManagePosts')}
                  disabled={!isAdmin}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Manage Salary Payments & Remuneration
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allows recording disbursed payments and modifying transactions
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.canManagePayments}
                  onChange={() => handlePermissionToggle('canManagePayments')}
                  disabled={!isAdmin}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    View Monthly Salary & Performance Reports
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allows accessing cross-promoter ledger statements
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.canViewReports}
                  onChange={() => handlePermissionToggle('canViewReports')}
                  disabled={!isAdmin}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xs border border-white/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Export PDF Dossiers & Excel Sheets
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allows downloading official agency summary documents
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.canExportData}
                  onChange={() => handlePermissionToggle('canExportData')}
                  disabled={!isAdmin}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Agency Details */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Building className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Agency Profile & Cloud Endpoints
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10">
                <span className="text-slate-400 block text-[11px]">Agency Organization</span>
                <strong className="text-slate-800 dark:text-slate-200 text-sm">FW Marketing Agency</strong>
              </div>
              <div className="p-3 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10">
                <span className="text-slate-400 block text-[11px]">Active Currency</span>
                <strong className="text-slate-800 dark:text-slate-200 text-sm">₹ INR (Indian Rupee)</strong>
              </div>
              <div className="p-3 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10">
                <span className="text-slate-400 block text-[11px]">Firestore Database ID</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono text-[11px] truncate block">
                  ai-studio-fwmarkettingagen-071f4460-dfc7-4077-a89d-fd0fbdb31458
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-white/60 dark:border-white/10">
                <span className="text-slate-400 block text-[11px]">Firebase Storage Bucket</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono text-[11px] truncate block">
                  nomadic-ship-gtvkm.firebasestorage.app
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Brand Asset & Storage Hub */}
        <div className="space-y-6">
          {/* BRAND ASSET & STORAGE HUB */}
          <div
            id="brand-storage-hub-card"
            className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Brand Asset & Storage Hub</span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20">
                      Firebase Storage
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Host and synchronize the official agency logo across all devices
                  </p>
                </div>
              </div>
            </div>

            {/* Non-admin warning notice if in staff mode */}
            {!isAdmin && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-800 dark:text-amber-300">
                  <p className="font-semibold">Staff View-Only Mode</p>
                  <p className="text-[11px] opacity-90">
                    Switch to Admin role to upload new logos or modify cloud branding assets.
                  </p>
                </div>
              </div>
            )}

            {/* Current Active Primary Logo Card */}
            <div
              id="current-primary-logo-section"
              className="p-4 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/60 dark:border-white/10 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Current Primary Logo
                </span>
                <span
                  id="primary-logo-status-badge"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isCustomLogoActive
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                  {isCustomLogoActive ? 'Custom Logo (Firebase Storage)' : 'Default Logo (Bundled Vector)'}
                </span>
              </div>

              {/* Logo Preview Stage with object-fit: contain */}
              <div className="flex items-center justify-center p-4 rounded-xl bg-slate-100/70 dark:bg-slate-950/70 border border-slate-200/50 dark:border-slate-800/50 min-h-[100px] overflow-hidden">
                <FWLogo
                  className="h-16 w-auto max-w-[220px] object-contain drop-shadow-sm select-none"
                  alt="FW Marketing Agency Active Primary Logo"
                />
              </div>

              {/* Storage Info Details */}
              <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                <div className="flex items-center justify-between">
                  <span>Storage Bucket:</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 font-semibold truncate max-w-[170px]">
                    nomadic-ship-gtvkm.firebasestorage.app
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Storage Path:</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[170px]" title={branding.logoStoragePath || 'Bundled SVG'}>
                    {branding.logoStoragePath || 'assets/default/fw-logo.svg'}
                  </span>
                </div>
                {branding.logoFileName && (
                  <div className="flex items-center justify-between">
                    <span>File Name:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[170px]">
                      {branding.logoFileName}
                    </span>
                  </div>
                )}
                {branding.fileSize && (
                  <div className="flex items-center justify-between">
                    <span>Asset Size:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {formatBytes(branding.fileSize)}
                    </span>
                  </div>
                )}
                {branding.updatedAt && (
                  <div className="flex items-center justify-between">
                    <span>Last Updated:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {new Date(branding.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons: Copy Download URL & Remove Custom Logo */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  id="copy-logo-url-btn"
                  onClick={handleCopyUrl}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200/60 hover:bg-slate-200 dark:bg-slate-700/60 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copied URL!' : 'Copy Asset URL'}</span>
                </button>

                {isAdmin && isCustomLogoActive && (
                  <button
                    id="remove-custom-logo-btn"
                    onClick={() => setShowResetConfirm(true)}
                    disabled={isUploading}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-300/60 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors disabled:opacity-50"
                    title="Remove custom logo and restore default FW logo"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Remove Custom Logo</span>
                  </button>
                )}
              </div>
            </div>

            {/* Upload Progress Bar (Live Firebase Storage Upload Progress) */}
            {isUploading && (
              <div
                id="upload-progress-container"
                className="space-y-1.5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 animate-in fade-in"
              >
                <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
                  <span className="flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Uploading to Firebase Storage (branding/logos/)...
                  </span>
                  <span className="font-mono">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-amber-200/80 dark:bg-amber-950/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* STAGED CUSTOM FILE PREVIEW CARD (When a file is picked from device) */}
            {selectedFile && selectedPreviewUrl && (
              <div
                id="staged-file-preview-card"
                className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border-2 border-amber-500/40 space-y-3 animate-in fade-in zoom-in-95"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Selected Logo Preview
                    </span>
                  </div>
                  <button
                    onClick={handleClearSelectedFile}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
                    title="Cancel selection"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Local preview image */}
                <div className="flex items-center justify-center p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-500/20 min-h-[90px] max-h-[120px] overflow-hidden">
                  <img
                    src={selectedPreviewUrl}
                    alt="Selected logo preview"
                    className="max-h-24 w-auto object-contain"
                    style={{ objectFit: 'contain' }}
                  />
                </div>

                {/* Staged file metadata */}
                <div className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                      {selectedFile.name}
                    </span>
                    <span className="font-mono text-slate-500">
                      {formatBytes(selectedFile.size)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>MIME Type: {selectedFile.type || 'image/png'}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Validated</span>
                  </div>
                </div>

                {/* Primary Upload Button */}
                <button
                  id="confirm-upload-custom-logo-btn"
                  onClick={handleUploadSelectedToStorage}
                  disabled={isUploading || !isAdmin}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs shadow-md shadow-orange-500/25 transition-all active:scale-[0.99] disabled:opacity-50"
                >
                  <UploadCloud className={`w-4 h-4 ${isUploading ? 'animate-bounce' : ''}`} />
                  <span>
                    {isUploading ? 'Uploading to Firebase Storage...' : 'Upload Official Logo to Firebase Storage'}
                  </span>
                </button>
              </div>
            )}

            {/* CUSTOM LOGO DROPZONE & FILE PICKER */}
            {!selectedFile && (
              <div
                id="custom-logo-dropzone"
                onDragOver={(e) => {
                  e.preventDefault();
                  if (isAdmin) setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => {
                  if (isAdmin && !isUploading) {
                    fileInputRef.current?.click();
                  } else if (!isAdmin) {
                    showToast('Admin privileges required to upload logo', 'error');
                  }
                }}
                className={`p-5 rounded-2xl border-2 border-dashed text-center transition-all ${
                  !isAdmin
                    ? 'border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                    : dragOver
                    ? 'border-amber-500 bg-amber-500/10 cursor-pointer'
                    : 'border-slate-300/80 dark:border-slate-700 hover:border-amber-500/60 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 cursor-pointer'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  id="logo-file-input"
                  accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={!isAdmin || isUploading}
                />
                <div className="w-10 h-10 mx-auto rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Upload Custom Logo Image
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  PNG, JPG, JPEG, WEBP or SVG (Max 10 MB)
                </p>
                <span className="inline-block mt-2 px-3 py-1 rounded-xl text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-2xs">
                  Browse Files
                </span>
              </div>
            )}

            {/* Validation Error Message */}
            {fileValidationError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{fileValidationError}</span>
              </div>
            )}

            {/* ONE-CLICK ACTION: Upload Official Logo to Firebase Storage */}
            {!selectedFile && (
              <button
                id="upload-official-bundled-logo-btn"
                onClick={handleUploadOfficialToStorage}
                disabled={isUploading || !isAdmin}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/30 font-bold text-xs transition-all active:scale-[0.99] disabled:opacity-50"
                title="Upload the bundled official FW Marketing Agency logo to Firebase Storage bucket"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Upload Official Logo to Firebase Storage</span>
              </button>
            )}
          </div>

          {/* Appearance Theme Switcher */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Display & Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select your interface color scheme:
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => theme === 'dark' && toggleTheme()}
                className={`flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-bold transition-all ${
                  theme === 'light'
                    ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-700 shadow-xs'
                    : 'border-white/60 dark:border-white/10 bg-white/30 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500" />
                <span>Light Mode</span>
              </button>
              <button
                onClick={() => theme === 'light' && toggleTheme()}
                className={`flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-bold transition-all ${
                  theme === 'dark'
                    ? 'border-indigo-500/40 bg-indigo-500/20 text-indigo-300 shadow-xs'
                    : 'border-white/60 dark:border-white/10 bg-white/30 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          {/* Database Operations */}
          <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 rounded-3xl border border-white/60 dark:border-white/10 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Database Governance
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage test datasets or reset records in Firebase Firestore:
            </p>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleSeedData}
                disabled={isSeeding}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-500/20 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isSeeding ? 'animate-spin' : ''}`} />
                <span>{isSeeding ? 'Seeding Records...' : 'Load Sample Agency Data'}</span>
              </button>

              {isAdmin && (
                <button
                  onClick={handleClearData}
                  disabled={isClearing}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold text-xs transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isClearing ? 'Clearing...' : 'Clear All Database Records'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Resetting Logo */}
      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Remove Custom Logo"
        message="Are you sure you want to remove the custom logo and restore the default FW Marketing Agency logo? This will update the application header immediately."
        confirmLabel="Remove & Restore Default"
        cancelLabel="Keep Current Logo"
        isDestructive={true}
        onConfirm={handleConfirmResetLogo}
        onClose={() => setShowResetConfirm(false)}
      />
    </div>
  );
};
