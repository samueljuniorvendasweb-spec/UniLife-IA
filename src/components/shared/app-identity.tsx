'use client';

import Link from 'next/link';
import { Icons } from '@/components/shared/icons';
import { useAppConfig } from '@/hooks/use-app-config';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface AppIdentityProps {
  variant?: 'default' | 'inverse';
  appName?: string;
  logoUrl?: string;
  layout?: 'horizontal' | 'vertical';
  onClick?: () => void;
}

export function AppIdentity({
  variant,
  appName: appNameProp,
  logoUrl: logoUrlProp,
  layout = 'horizontal',
  onClick,
}: AppIdentityProps) {
  const { config: remoteConfig, loading } = useAppConfig();

  const isPreview = appNameProp !== undefined || logoUrlProp !== undefined;
  const appName = appNameProp !== undefined ? appNameProp : remoteConfig.appName;
  const logoUrl = logoUrlProp !== undefined ? logoUrlProp : remoteConfig.logoUrl;
  const isLoading = !isPreview && loading;

  const isVertical = layout === 'vertical';

  const containerClasses = isVertical
    ? 'flex flex-col items-center space-y-4'
    : 'flex items-center space-x-3';

  const logoSize = isVertical ? 'h-24 w-24' : 'h-16 w-16';
  const textSize = isVertical ? 'text-3xl' : 'text-2xl';

  const content = (
    <>
      {isLoading ? (
        <>
          <Skeleton className={cn(logoSize, 'rounded-full')} />
          <Skeleton className="h-6 w-24" />
        </>
      ) : (
        <>
          {logoUrl ? (
            <img src={logoUrl} alt={appName} className={logoSize} />
          ) : (
            <Icons.logo
              className={cn(
                logoSize,
                variant === 'inverse' ? 'text-primary-foreground' : 'text-primary'
              )}
            />
          )}
          <span
            className={cn(
              'font-headline font-bold',
              textSize,
              variant === 'inverse'
                ? 'text-primary-foreground'
                : 'text-primary'
            )}
          >
            {appName}
          </span>
        </>
      )}
    </>
  );

  if (isPreview || onClick) {
    return (
      <div 
        className={cn(containerClasses, onClick && "cursor-pointer transition-opacity hover:opacity-80")} 
        onClick={onClick}
      >
        {content}
      </div>
    );
  }

  return (
    <Link href="/" className={containerClasses}>
      {content}
    </Link>
  );
}
