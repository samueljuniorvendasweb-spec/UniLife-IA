'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { type NavItem, NAV_ITEMS, ADMIN_MASTER_EMAIL } from '@/lib/constants';
import { useAuth } from '@/context/auth-provider';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  sidebarMenuButtonVariants,
  useSidebar,
} from '@/components/ui/sidebar';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MainNav() {
  const pathname = usePathname();
  const { user, isAdmin: contextIsAdmin } = useAuth();
  const { setOpenMobile, isMobile } = useSidebar();

  const initiallyOpen =
    NAV_ITEMS.find((item) =>
      item.children?.some((child) => child.path === pathname)
    )?.label || '';
  const [openCollapsible, setOpenCollapsible] = useState(initiallyOpen);

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const renderNavItem = (item: NavItem) => {
    const isMaster = user?.email?.toLowerCase() === ADMIN_MASTER_EMAIL.toLowerCase();
    const hasAdminAccess = contextIsAdmin || isMaster || user?.role === 'admin';

    if (item.adminOnly && !hasAdminAccess) {
      return null;
    }

    const isChildActive = item.children
      ? item.children.some((child) => child.path === pathname)
      : false;

    if (item.children) {
      return (
        <SidebarMenuItem key={item.label} asChild className="w-full">
          <Collapsible
            open={isChildActive || openCollapsible === item.label}
            onOpenChange={(isOpen) =>
              setOpenCollapsible(isOpen ? item.label : '')
            }
          >
            <CollapsibleTrigger asChild>
              <div
                role="button"
                className={cn(
                  sidebarMenuButtonVariants({ variant: 'default' }),
                  'w-full justify-between'
                )}
              >
                <div className="flex items-center gap-2">
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200 data-[state=open]:rotate-90" />
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="group-data-[collapsible=icon]:hidden">
              <div className="ml-7 mt-1 flex flex-col gap-1 border-l border-muted-foreground/20 py-1 pl-4">
                {item.children.map((child) => {
                  const isChildLinkActive = pathname === child.path;
                  return (
                    <Link
                      key={child.path}
                      href={child.path!}
                      data-active={isChildLinkActive}
                      onClick={handleLinkClick}
                      className={cn(
                        'block rounded-md p-2 text-sm hover:bg-sidebar-accent transition-all',
                        isChildLinkActive
                          ? 'bg-sidebar-accent font-bold text-white'
                          : 'text-white/80'
                      )}
                    >
                      {child.label}
                    </Link>
                  );
                })}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </SidebarMenuItem>
      );
    }

    const isActive = item.path ? pathname === item.path : false;
    return (
      <SidebarMenuItem key={item.path}>
        <SidebarMenuButton
          asChild
          isActive={isActive}
          tooltip={{
            children: item.label,
            className: 'bg-sidebar-primary text-sidebar-primary-foreground',
          }}
        >
          <Link href={item.path!} data-active={isActive} onClick={handleLinkClick}>
            <item.icon className="h-4 w-4" />
            <span className={cn(isActive && "font-bold text-white")}>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return <SidebarMenu>{NAV_ITEMS.map(renderNavItem)}</SidebarMenu>;
}
