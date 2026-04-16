import { type Timestamp } from 'firebase/firestore';

export interface DiaryEntry {
    id: string;
    diaryType: string;
    createdAt: any;
    data: any;
    userId: string;
}

export interface ActionTask {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  createdAt: any;
}

export interface GameData {
  saude: number;
  bem_estar: number;
  carreira: number;
  financas: number;
  last_update: Timestamp;
  last_full_recharge?: Timestamp;
  saude_level: number;
  bem_estar_level: number;
  carreira_level: number;
  financas_level: number;
  completion_counts?: {
    [key: string]: number;
  }
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  objective: string;
  startDate: Timestamp;
  endDate: Timestamp;
  term: 'short' | 'medium' | 'long';
  status: 'not-started' | 'in-progress' | 'completed' | 'stopped';
  feeling?: 'happy' | 'anxious' | 'motivated' | 'overwhelmed' | 'neutral';
  createdAt: Timestamp;
}
