'use client';

import { useMemo, useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-provider';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, Timestamp, limit } from 'firebase/firestore';
import { isToday, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DiaryPageClient } from '@/components/dashboard/diary-page-client';
import { financeJournalForm } from '@/lib/forms';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, CalendarDays } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const DailyBalance = () => {
  const { user, loading: authLoading } = useAuth();
  const db = useFirestore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  const userId = user?.id;
  const entriesQuery = useMemoFirebase(() => {
    if (!isMounted || authLoading || !userId || !db) return null;
    // Removido o orderBy para evitar a necessidade de índices compostos manuais que causam erros de permissão
    return query(
      collection(db, 'users', userId, 'diaryEntries'),
      where('diaryType', '==', 'finance-journal'),
      limit(100)
    );
  }, [userId, db, authLoading, isMounted]);

  const { data: rawEntries, isLoading } = useCollection<{ income?: number; majorExpenses?: number; incomeSource?: string; expenseDescription?: string }>(entriesQuery);

  const stats = useMemo(() => {
    if (!rawEntries || rawEntries.length === 0) return { income: 0, expenses: 0, balance: 0, dateLabel: 'Hoje', isPlaceholder: true };

    // Ordenação manual para garantir consistência sem exigir índices compostos
    const entries = [...rawEntries].sort((a, b) => {
        const timeA = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
    });

    // 1. Tenta pegar as entradas de hoje
    let targetEntries = entries.filter(e => e.createdAt instanceof Timestamp && isToday(e.createdAt.toDate()));
    let dateLabel = 'Hoje';

    // 2. Se não houver nada hoje, pega o dia do registro mais recente
    if (targetEntries.length === 0 && entries.length > 0) {
      const latestDate = entries[0].createdAt instanceof Timestamp ? entries[0].createdAt.toDate() : new Date();
      targetEntries = entries.filter(e => {
        const eDate = e.createdAt instanceof Timestamp ? e.createdAt.toDate() : new Date();
        return format(eDate, 'yyyy-MM-dd') === format(latestDate, 'yyyy-MM-dd');
      });
      dateLabel = format(latestDate, "dd 'de' MMMM", { locale: ptBR });
    }

    const income = targetEntries.reduce((acc, e) => acc + (Number(e.data.income) || 0), 0);
    const expenses = targetEntries.reduce((acc, e) => acc + (Number(e.data.majorExpenses) || 0), 0);
    
    return { 
      income, 
      expenses, 
      balance: income - expenses, 
      dateLabel,
      isPlaceholder: false 
    };
  }, [rawEntries]);

  if (isLoading && (!rawEntries || !rawEntries.length)) return null;

  const balanceColorClass = stats.balance > 0 ? 'text-chart-1' : stats.balance < 0 ? 'text-destructive' : 'text-muted-foreground';
  const BalanceIcon = stats.balance > 0 ? TrendingUp : stats.balance < 0 ? TrendingDown : Minus;

  return (
    <Card className="mb-6 border-primary/20 bg-background/50 backdrop-blur-xl">
      <CardHeader className="flex flex-col sm:flex-row items-center sm:items-start justify-between space-y-4 sm:space-y-0 pb-4 text-center sm:text-left">
        <div className="flex flex-col items-center sm:items-start space-y-1">
          <div className="flex items-center gap-2">
            <CardTitle className="font-headline">Resumo de Fluxo</CardTitle>
            <Badge variant="outline" className="text-[10px] border-primary/20 text-primary uppercase font-bold">
              <CalendarDays className="mr-1 h-3 w-3" /> {stats.dateLabel}
            </Badge>
          </div>
          <CardDescription>Visualização dos últimos ativos e passivos registrados.</CardDescription>
        </div>
        <div className={cn('flex flex-col items-center sm:items-end gap-1')}>
          <div className={cn('flex items-center gap-2 text-2xl font-bold', balanceColorClass)}>
            <BalanceIcon className="h-6 w-6" />
            <span>R$ {stats.balance.toFixed(2)}</span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-tighter opacity-60">Sinal Financeiro</p>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div className="rounded-xl border border-white/5 bg-muted/20 p-4 text-center transition-all hover:bg-muted/30">
            <p className="text-[10px] font-bold uppercase text-muted-foreground mb-1 tracking-widest">Total Receitas</p>
            <p className="text-2xl font-bold text-chart-1">R$ {stats.income.toFixed(2)}</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-muted/20 p-4 text-center transition-all hover:bg-muted/30">
            <p className="text-[10px] font-bold uppercase text-muted-foreground mb-1 tracking-widest">Total Despesas</p>
            <p className="text-2xl font-bold text-destructive">R$ {stats.expenses.toFixed(2)}</p>
          </div>
        </div>
        {stats.isPlaceholder && (
          <p className="text-[10px] text-center text-muted-foreground mt-4 italic">
            Nenhum registro encontrado. Adicione entradas para monitorar sua saúde financeira.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default function FinanceJournalPage() {
  return (
    <DiaryPageClient config={financeJournalForm}>
      <DailyBalance />
    </DiaryPageClient>
  );
}