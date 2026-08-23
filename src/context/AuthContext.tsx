import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import { auth } from '../firebase';
import { UserProfile, UserRole, UserPermissions } from '../types';
import { getUserProfile, saveUserProfile } from '../services/db';

const defaultAdminPermissions: UserPermissions = {
  canManagePromoters: true,
  canManagePosts: true,
  canManagePayments: true,
  canViewReports: true,
  canExportData: true,
  canManageSettings: true,
};

const defaultStaffPermissions: UserPermissions = {
  canManagePromoters: false,
  canManagePosts: true,
  canManagePayments: false,
  canViewReports: true,
  canExportData: false,
  canManageSettings: false,
};

interface AuthContextType {
  currentUser: User | null;
  user: User | null;
  userProfile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  permissions: UserPermissions;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  quickLoginAs: (role: UserRole) => Promise<void>;
  updatePermissions: (permissions: Partial<UserPermissions>) => Promise<void>;
  updateUserPermissions: (permissions: Partial<UserPermissions>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  user: null,
  userProfile: null,
  role: 'admin',
  isAdmin: true,
  permissions: defaultAdminPermissions,
  loading: true,
  loginWithGoogle: async () => {},
  signInWithGoogle: async () => {},
  logout: async () => {},
  quickLoginAs: async () => {},
  updatePermissions: async () => {},
  updateUserPermissions: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    const savedRole = (localStorage.getItem('fw_active_role') as UserRole) || 'admin';
    return {
      userId: `agency-session-${savedRole}`,
      name: savedRole === 'admin' ? 'Agency Executive Admin' : 'Campaign Staff Specialist',
      email: savedRole === 'admin' ? 'admin@fwmarketing.com' : 'staff@fwmarketing.com',
      role: savedRole,
      permissions: savedRole === 'admin' ? defaultAdminPermissions : defaultStaffPermissions,
      createdAt: new Date().toISOString(),
    };
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        let profile = await getUserProfile(user.uid);
        if (!profile) {
          const isDemoStaff = user.email?.includes('staff');
          const role: UserRole = isDemoStaff ? 'staff' : 'admin';
          profile = {
            userId: user.uid,
            name: user.displayName || (user.email ? user.email.split('@')[0] : 'Agency Administrator'),
            email: user.email || 'admin@fwmarketing.com',
            role,
            permissions: role === 'admin' ? defaultAdminPermissions : defaultStaffPermissions,
            createdAt: new Date().toISOString(),
          };
          try {
            await saveUserProfile(profile);
          } catch (e) {
            console.warn('Profile save note:', e);
          }
        }
        setUserProfile(profile);
      } else {
        // If not authenticated via Google, maintain selected local session role
        const savedRole = (localStorage.getItem('fw_active_role') as UserRole) || 'admin';
        setUserProfile({
          userId: `agency-session-${savedRole}`,
          name: savedRole === 'admin' ? 'Agency Executive Admin' : 'Campaign Staff Specialist',
          email: savedRole === 'admin' ? 'admin@fwmarketing.com' : 'staff@fwmarketing.com',
          role: savedRole,
          permissions: savedRole === 'admin' ? defaultAdminPermissions : defaultStaffPermissions,
          createdAt: new Date().toISOString(),
        });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      let profile = await getUserProfile(user.uid);
      if (!profile) {
        profile = {
          userId: user.uid,
          name: user.displayName || 'Agency User',
          email: user.email || '',
          role: 'admin',
          permissions: defaultAdminPermissions,
          createdAt: new Date().toISOString(),
        };
        try {
          await saveUserProfile(profile);
        } catch (e) {
          console.warn('Profile save note:', e);
        }
      }
      localStorage.setItem('fw_active_role', profile.role);
      setUserProfile(profile);
    } catch (err: any) {
      console.warn('Google sign-in status:', err?.message || err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Sign out note:', e);
    }
    const defaultRole: UserRole = 'admin';
    localStorage.setItem('fw_active_role', defaultRole);
    setUserProfile({
      userId: `agency-session-${defaultRole}`,
      name: 'Agency Executive Admin',
      email: 'admin@fwmarketing.com',
      role: defaultRole,
      permissions: defaultAdminPermissions,
      createdAt: new Date().toISOString(),
    });
  };

  const quickLoginAs = async (role: UserRole) => {
    setLoading(true);
    try {
      localStorage.setItem('fw_active_role', role);
      const newProfile: UserProfile = {
        userId: currentUser ? currentUser.uid : `agency-session-${role}`,
        name: currentUser?.displayName || (role === 'admin' ? 'Agency Executive Admin' : 'Campaign Staff Specialist'),
        email: currentUser?.email || (role === 'admin' ? 'admin@fwmarketing.com' : 'staff@fwmarketing.com'),
        role,
        permissions: role === 'admin' ? defaultAdminPermissions : defaultStaffPermissions,
        createdAt: new Date().toISOString(),
      };
      setUserProfile(newProfile);
      if (currentUser) {
        try {
          await saveUserProfile(newProfile);
        } catch (e) {
          console.warn('Profile sync note:', e);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const updateUserPermissions = async (updatedPerms: Partial<UserPermissions>) => {
    if (!userProfile) return;
    const newPerms = { ...userProfile.permissions, ...updatedPerms };
    const updatedProfile = { ...userProfile, permissions: newPerms };
    setUserProfile(updatedProfile);
    if (currentUser) {
      try {
        await saveUserProfile(updatedProfile);
      } catch (e) {
        console.warn('Permissions save note:', e);
      }
    }
  };

  const role: UserRole = userProfile?.role || 'admin';
  const isAdmin = role === 'admin';
  const permissions = userProfile?.permissions || (isAdmin ? defaultAdminPermissions : defaultStaffPermissions);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        user: currentUser,
        userProfile,
        role,
        isAdmin,
        permissions,
        loading,
        loginWithGoogle,
        signInWithGoogle: loginWithGoogle,
        logout,
        quickLoginAs,
        updatePermissions: updateUserPermissions,
        updateUserPermissions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
