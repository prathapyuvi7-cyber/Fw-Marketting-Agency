import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { storage, db } from '../firebase';

export interface AgencyBranding {
  primaryLogoUrl: string;
  logoUrl: string; // compatibility alias
  logoStoragePath?: string;
  logoFileName?: string;
  fileSize?: number;
  contentType?: string;
  updatedAt: string;
  updatedBy?: string;
  logoType?: 'default' | 'firebase_storage' | 'custom';
}

export const BRANDING_DOC_PATH = 'settings/branding';
export const DEFAULT_LOGO_URL = '/fw-logo.svg';
export const MAX_LOGO_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
];

export const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];

/**
 * Validates a logo file before upload
 */
export function validateLogoFile(file: File): { valid: boolean; error?: string } {
  if (!file) {
    return { valid: false, error: 'Please select a logo image first.' };
  }

  const name = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasValidMime = file.type ? ALLOWED_MIME_TYPES.includes(file.type.toLowerCase()) : false;

  if (!hasValidExt && !hasValidMime) {
    return {
      valid: false,
      error: 'Unsupported file type. Please upload PNG, JPG, JPEG, WEBP or SVG.',
    };
  }

  if (file.size > MAX_LOGO_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 10 MB.`,
    };
  }

  return { valid: true };
}

/**
 * Uploads a logo file to Firebase Storage under branding/logos/ and saves to Firestore
 */
export async function uploadLogoToStorage(
  fileOrBlob: File | Blob,
  options?: {
    customFileName?: string;
    onProgress?: (percent: number) => void;
    updatedBy?: string;
  }
): Promise<AgencyBranding> {
  const onProgress = options?.onProgress;
  const updatedBy = options?.updatedBy || 'Admin';

  if (!storage) {
    throw new Error(
      'Firebase Storage is not initialized or accessible. Please check your Firebase project configuration.'
    );
  }

  let fileName = options?.customFileName;
  let contentType = 'image/png';
  let fileSize = fileOrBlob.size;

  if (fileOrBlob instanceof File) {
    fileName = fileName || fileOrBlob.name;
    contentType = fileOrBlob.type || 'image/png';
  } else {
    fileName = fileName || 'official-fw-logo.svg';
    contentType = fileOrBlob.type || 'image/svg+xml';
  }

  // Sanitize filename & create unique storage path in branding/logos/
  const ext = fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.')) : '.png';
  const cleanBaseName = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 30);
  const uniqueStoragePath = `branding/logos/logo_${Date.now()}_${cleanBaseName}${ext}`;

  const storageReference = ref(storage, uniqueStoragePath);
  const metadata = {
    contentType,
    customMetadata: {
      app: 'FW Marketing Agency',
      assetType: 'primary-logo',
      originalName: fileName,
      uploadedAt: new Date().toISOString(),
      updatedBy,
    },
  };

  // Execute resumable upload with live progress tracking
  const uploadTask = uploadBytesResumable(storageReference, fileOrBlob, metadata);

  await new Promise<void>((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const percent = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          if (onProgress) {
            onProgress(percent);
          }
        }
      },
      (error) => {
        console.error('Firebase Storage upload error:', error);
        reject(error);
      },
      () => {
        resolve();
      }
    );
  });

  // Retrieve Firebase Storage download URL
  let downloadUrl: string;
  try {
    downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
  } catch (urlErr: any) {
    throw new Error(
      `File uploaded to Firebase Storage, but failed to retrieve public download URL: ${urlErr.message || urlErr}`
    );
  }

  // Construct branding record
  const brandingData: AgencyBranding = {
    primaryLogoUrl: downloadUrl,
    logoUrl: downloadUrl, // legacy compatibility
    logoStoragePath: uniqueStoragePath,
    logoFileName: fileName,
    fileSize,
    contentType,
    logoType: 'firebase_storage',
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  // Cache in localStorage for immediate local startup
  try {
    localStorage.setItem('fw_primary_logo_url', downloadUrl);
    localStorage.setItem('fw_agency_branding', JSON.stringify(brandingData));
  } catch (e) {
    console.warn('LocalStorage branding cache warning:', e);
  }

  // Persist to Firestore settings/branding
  try {
    const docRef = doc(db, BRANDING_DOC_PATH);
    await setDoc(docRef, brandingData, { merge: true });
  } catch (dbErr: any) {
    throw new Error(
      `Logo uploaded to Storage successfully (${uniqueStoragePath}), but Firestore database update failed: ${dbErr.message || dbErr}`
    );
  }

  return brandingData;
}

/**
 * Uploads the official bundled vector logo into Firebase Storage
 */
export async function uploadOfficialBundledLogo(
  onProgress?: (percent: number) => void,
  updatedBy?: string
): Promise<AgencyBranding> {
  const response = await fetch(DEFAULT_LOGO_URL);
  if (!response.ok) {
    throw new Error(`Failed to load bundled official logo: ${response.statusText}`);
  }
  const blob = await response.blob();
  return uploadLogoToStorage(blob, {
    customFileName: 'fw-marketing-agency-official-logo.svg',
    onProgress,
    updatedBy,
  });
}

/**
 * Subscribes to realtime updates of the agency branding configuration from Firestore
 */
export function subscribeToBrandingSettings(
  onUpdate: (branding: AgencyBranding) => void,
  onError?: (err: Error) => void
): () => void {
  const docRef = doc(db, BRANDING_DOC_PATH);
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<AgencyBranding>;
        const activeUrl = data.primaryLogoUrl || data.logoUrl || DEFAULT_LOGO_URL;
        const normalized: AgencyBranding = {
          primaryLogoUrl: activeUrl,
          logoUrl: activeUrl,
          logoStoragePath: data.logoStoragePath,
          logoFileName: data.logoFileName || 'logo',
          fileSize: data.fileSize,
          contentType: data.contentType,
          logoType: data.logoType || (data.logoStoragePath ? 'firebase_storage' : 'custom'),
          updatedAt: data.updatedAt || new Date().toISOString(),
          updatedBy: data.updatedBy || 'Admin',
        };

        try {
          localStorage.setItem('fw_primary_logo_url', activeUrl);
          localStorage.setItem('fw_agency_branding', JSON.stringify(normalized));
        } catch {
          // ignore
        }

        onUpdate(normalized);
      } else {
        const fallback: AgencyBranding = {
          primaryLogoUrl: DEFAULT_LOGO_URL,
          logoUrl: DEFAULT_LOGO_URL,
          logoType: 'default',
          logoFileName: 'fw-logo.svg',
          updatedAt: new Date().toISOString(),
          updatedBy: 'System',
        };
        onUpdate(fallback);
      }
    },
    (err) => {
      console.warn('Branding subscription warning:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Removes custom logo from active branding, optionally deletes the file from Firebase Storage,
 * and restores the default bundled logo.
 */
export async function removeCustomLogo(
  currentBranding?: AgencyBranding,
  updatedBy?: string
): Promise<void> {
  // If there's an existing custom file in Firebase Storage, safely attempt deletion
  if (storage && currentBranding?.logoStoragePath && currentBranding.logoStoragePath.startsWith('branding/')) {
    try {
      const fileRef = ref(storage, currentBranding.logoStoragePath);
      await deleteObject(fileRef);
    } catch (delErr) {
      console.warn('Could not delete old logo from Storage (continuing reset):', delErr);
    }
  }

  // Clear local storage cache
  try {
    localStorage.removeItem('fw_primary_logo_url');
    localStorage.removeItem('fw_agency_branding');
  } catch {
    // ignore
  }

  // Reset Firestore settings/branding to default
  const defaultBranding: AgencyBranding = {
    primaryLogoUrl: DEFAULT_LOGO_URL,
    logoUrl: DEFAULT_LOGO_URL,
    logoStoragePath: '',
    logoFileName: 'fw-logo.svg',
    logoType: 'default',
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'Admin',
  };

  const docRef = doc(db, BRANDING_DOC_PATH);
  await setDoc(docRef, defaultBranding, { merge: true });
}

/**
 * Helper to format file bytes into readable string (e.g. 240 KB, 1.2 MB)
 */
export function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
