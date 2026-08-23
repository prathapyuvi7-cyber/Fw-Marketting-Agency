import React, { useState, useEffect } from 'react';
import { useBranding } from '../../context/BrandingContext';

interface FWLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'custom';
  alt?: string;
  src?: string;
}

export const FWLogo: React.FC<FWLogoProps> = ({
  className = 'h-10 sm:h-11 w-auto',
  size,
  alt = 'FW Marketing Agency Official Logo',
  src,
}) => {
  const { primaryLogoUrl } = useBranding();
  const [hasError, setHasError] = useState(false);

  const targetSrc = src || primaryLogoUrl || '/fw-logo.svg';

  // Reset error flag if target image URL changes
  useEffect(() => {
    setHasError(false);
  }, [targetSrc]);

  const sizeClasses = {
    sm: 'h-8 sm:h-9 w-auto',
    md: 'h-10 sm:h-11 w-auto',
    lg: 'h-14 sm:h-16 w-auto',
    xl: 'h-20 sm:h-24 w-auto',
    custom: '',
  };

  const appliedClass = size ? sizeClasses[size] : className;
  const activeSrc = hasError ? '/fw-logo.svg' : targetSrc;

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!hasError) setHasError(true);
      }}
      className={`${appliedClass} shrink-0 select-none object-contain transition-transform`}
      style={{
        objectFit: 'contain',
        width: 'auto',
      }}
      loading="eager"
    />
  );
};

export default FWLogo;
