import React from 'react';

interface LoaderProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function Loader({ message, size = 'md' }: LoaderProps) {
  const sizeStyles = {
    sm: 'w-8 h-8 border-2',
    md: 'w-12 h-12 border-4',
    lg: 'w-16 h-16 border-4',
  };

  const textSizeStyles = {
    sm: 'text-[11px]',
    md: 'text-[12px]',
    lg: 'text-[14px]',
  };

  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <div 
          className={`${sizeStyles[size]} border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4`}
        ></div>
        {message && (
          <p className={`text-gray-600 ${textSizeStyles[size]}`}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
