import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AgencyBranding,
  subscribeToBrandingSettings,
  uploadLogoToStorage,
  uploadOfficialBundledLogo as uploadOfficialLogoService,
  removeCustomLogo as removeCustomLogoService,
  DEFAULT_LOGO_URL,
} from '../services/storage';

interface BrandingContextType {
  branding: AgencyBranding;
  primaryLogoUrl: string;
  logoUrl: string; // compatibility alias
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
  uploadLogo: (
    fileOrBlob: File | Blob,
    options?: { customFileName?: string; userEmail?: string }
  ) => Promise<AgencyBranding>;
  uploadOfficialLogo: (userEmail?: string) => Promise<AgencyBranding>;
  removeLogo: (userEmail?: string) => Promise<void>;
  // Backwards compatibility aliases
  uploadAndSetLogo: (
    fileOrBlob?: File | Blob,
    customFileName?: string
  ) => Promise<{ downloadUrl: string; fullPath: string }>;
  resetToDefaultLogo: () => Promise<void>;
}

const defaultBranding: AgencyBranding = {
  primaryLogoUrl: DEFAULT_LOGO_URL,
  logoUrl: DEFAULT_LOGO_URL,
  logoType: 'default',
  logoFileName: 'fw-logo.svg',
  updatedAt: new Date().toISOString(),
  updatedBy: 'System',
};

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export const BrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branding, setBranding] = useState<AgencyBranding>(() => {
    try {
      const cached = localStorage.getItem('fw_agency_branding');
      if (cached) {
        const parsed = JSON.parse(cached);
        const url = parsed.primaryLogoUrl || parsed.logoUrl || DEFAULT_LOGO_URL;
        return { ...parsed, primaryLogoUrl: url, logoUrl: url };
      }
      const cachedUrl = localStorage.getItem('fw_primary_logo_url');
      if (cachedUrl) {
        return { ...defaultBranding, primaryLogoUrl: cachedUrl, logoUrl: cachedUrl };
      }
    } catch {
      // Ignore
    }
    return defaultBranding;
  });

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to real-time Firestore updates
  useEffect(() => {
    const unsubscribe = subscribeToBrandingSettings(
      (updated) => {
        setBranding(updated);
        setError(null);
      },
      (err) => {
        console.warn('Real-time branding update notice:', err);
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const uploadLogo = async (
    fileOrBlob: File | Blob,
    options?: { customFileName?: string; userEmail?: string }
  ): Promise<AgencyBranding> => {
    try {
      setIsUploading(true);
      setUploadProgress(5);
      setError(null);

      const result = await uploadLogoToStorage(fileOrBlob, {
        customFileName: options?.customFileName,
        updatedBy: options?.userEmail,
        onProgress: (percent) => {
          setUploadProgress(percent);
        },
      });

      setBranding(result);
      setUploadProgress(100);
      return result;
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload logo to Firebase Storage.';
      setError(msg);
      throw err;
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 600);
    }
  };

  const uploadOfficialLogo = async (userEmail?: string): Promise<AgencyBranding> => {
    try {
      setIsUploading(true);
      setUploadProgress(10);
      setError(null);

      const result = await uploadOfficialLogoService(
        (percent) => {
          setUploadProgress(percent);
        },
        userEmail
      );

      setBranding(result);
      setUploadProgress(100);
      return result;
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload official logo to Firebase Storage.';
      setError(msg);
      throw err;
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 600);
    }
  };

  const removeLogo = async (userEmail?: string): Promise<void> => {
    try {
      setError(null);
      await removeCustomLogoService(branding, userEmail);
      setBranding({
        primaryLogoUrl: DEFAULT_LOGO_URL,
        logoUrl: DEFAULT_LOGO_URL,
        logoStoragePath: '',
        logoFileName: 'fw-logo.svg',
        logoType: 'default',
        updatedAt: new Date().toISOString(),
        updatedBy: userEmail || 'Admin',
      });
    } catch (err: any) {
      const msg = err?.message || 'Failed to remove custom logo.';
      setError(msg);
      throw err;
    }
  };

  // Compatibility helpers
  const uploadAndSetLogo = async (
    fileOrBlob?: File | Blob,
    customFileName?: string
  ): Promise<{ downloadUrl: string; fullPath: string }> => {
    if (fileOrBlob) {
      const res = await uploadLogo(fileOrBlob, { customFileName });
      return { downloadUrl: res.primaryLogoUrl, fullPath: res.logoStoragePath || '' };
    } else {
      const res = await uploadOfficialLogo();
      return { downloadUrl: res.primaryLogoUrl, fullPath: res.logoStoragePath || '' };
    }
  };

  const resetToDefaultLogo = async () => {
    await removeLogo();
  };

  const activeLogoUrl = branding.primaryLogoUrl || branding.logoUrl || DEFAULT_LOGO_URL;

  return (
    <BrandingContext.Provider
      value={{
        branding,
        primaryLogoUrl: activeLogoUrl,
        logoUrl: activeLogoUrl,
        isUploading,
        uploadProgress,
        error,
        uploadLogo,
        uploadOfficialLogo,
        removeLogo,
        uploadAndSetLogo,
        resetToDefaultLogo,
      }}
    >
      {children}
    </BrandingContext.Provider>
  );
};

export const useBranding = (): BrandingContextType => {
  const context = useContext(BrandingContext);
  if (!context) {
    return {
      branding: defaultBranding,
      primaryLogoUrl: DEFAULT_LOGO_URL,
      logoUrl: DEFAULT_LOGO_URL,
      isUploading: false,
      uploadProgress: 0,
      error: null,
      uploadLogo: async () => defaultBranding,
      uploadOfficialLogo: async () => defaultBranding,
      removeLogo: async () => {},
      uploadAndSetLogo: async () => ({ downloadUrl: DEFAULT_LOGO_URL, fullPath: '' }),
      resetToDefaultLogo: async () => {},
    };
  }
  return context;
};
