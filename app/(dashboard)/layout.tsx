'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { BarChart3, AlertCircle, Home, Shield } from 'lucide-react';
import { NetworkStatus } from '@/components/NetworkStatus';
import { cn } from '@/lib/utils';
import { useIsOwner } from '@/hooks/useIsOwner';

const navigation = [
  {
    name: 'Dashboard',
    href: '/',
    icon: Home,
  },
  {
    name: 'Alerts',
    href: '/alerts',
    icon: AlertCircle,
  },
];

const adminNavigation = {
  name: 'Admin',
  href: '/admin',
  icon: Shield,
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { isOwner } = useIsOwner();

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card">
        <div className="flex h-16 items-center justify-center border-b border-border">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold text-foreground">Liquidation Monitor</span>
          </div>
        </div>

        <nav className="space-y-2 p-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}

          {/* Admin link - only show if user is owner */}
          {isOwner && (
            <>
              <div className="my-2 border-t border-border" />
              <Link
                href={adminNavigation.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  pathname === adminNavigation.href
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <adminNavigation.icon className="h-5 w-5" />
                {adminNavigation.name}
              </Link>
            </>
          )}
        </nav>

        <div className="absolute bottom-4 left-4 right-4 rounded-lg border border-border bg-primary/10 p-4">
          <div className="flex items-center justify-center flex-col gap-1">
            <p className="text-xs font-medium text-muted-foreground">Network</p>
            <p className="text-base font-bold text-primary text-center">Stagenet Testnet</p>
            <p className="text-xs text-muted-foreground text-center">Chain ID: 99561</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="border-b border-border bg-card px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-foreground">
              {pathname === '/' && 'Dashboard'}
              {pathname === '/alerts' && 'Alert History'}
              {pathname === '/admin' && 'Admin Panel'}
              {pathname.startsWith('/wallet/') && 'Wallet Details'}
            </h1>
            <div className="flex items-center gap-4">
              <NetworkStatus />
              <appkit-button />
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
