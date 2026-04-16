import { HeartPulse, Smile, Landmark, Briefcase, LucideIcon } from 'lucide-react';

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  isEarned?: boolean;
}

export const ALL_BADGES: Badge[] = [
  {
    id: 'saude_mastery',
    title: 'Mestre da Saúde',
    description: 'Completou o ciclo de treinamento de Saúde pela primeira vez.',
    icon: HeartPulse,
  },
  {
    id: 'bem_estar_mastery',
    title: 'Mestre do Bem-estar',
    description: 'Completou o ciclo de treinamento de Bem-estar pela primeira vez.',
    icon: Smile,
  },
  {
    id: 'financas_mastery',
    title: 'Mestre das Finanças',
    description: 'Completou o ciclo de treinamento de Finanças pela primeira vez.',
    icon: Landmark,
  },
  {
    id: 'carreira_mastery',
    title: 'Mestre da Carreira',
    description: 'Completou o ciclo de treinamento de Carreira pela primeira vez.',
    icon: Briefcase,
  },
];
