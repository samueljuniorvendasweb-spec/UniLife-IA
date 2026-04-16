import {
  HeartPulse,
  Smile,
  Landmark,
  Briefcase,
  LayoutDashboard,
  Settings,
  Shield,
  BookOpen,
  ListChecks,
  Gamepad2,
  Target,
  Zap,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

export const ADMIN_MASTER_EMAIL = 'samueljunior.vendasweb@gmail.com';

export type NavItem = {
  path?: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  children?: NavItem[];
};

export const NAV_ITEMS: NavItem[] = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Diário',
    icon: BookOpen,
    children: [
      {
        path: '/dashboard/health-scan',
        label: 'Saúde',
        icon: HeartPulse,
      },
      {
        path: '/dashboard/wellness-diary',
        label: 'Bem-estar',
        icon: Smile,
      },
      {
        path: '/dashboard/finance-journal',
        label: 'Finanças',
        icon: Landmark,
      },
      {
        path: '/dashboard/career-log',
        label: 'Carreira Profissional',
        icon: Briefcase,
      },
      {
        path: '/dashboard/activity-log',
        label: 'Atividades',
        icon: ListChecks,
      },
    ],
  },
  {
    path: '/dashboard/sync-game',
    label: 'Sincronia',
    icon: Gamepad2,
  },
  {
    path: '/dashboard/integrations',
    label: 'Integrações de Apps',
    icon: Zap,
  },
  {
    path: '/dashboard/goals',
    label: 'Metas',
    icon: Target,
  },
  {
    path: '/dashboard/settings',
    label: 'Configurações',
    icon: Settings,
  },
  {
    path: '/lgpd',
    label: 'Privacidade & LGPD',
    icon: ShieldCheck,
  },
  {
    path: '/dashboard/admin/analytics',
    label: 'Painel do Admin',
    icon: Shield,
    adminOnly: true,
  },
];

export const SETTINGS_NAV_ITEMS: NavItem[] = [];
