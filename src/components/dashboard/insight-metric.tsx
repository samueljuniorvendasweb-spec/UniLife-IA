'use client';

import React, { useMemo } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Minus,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  ChartContainer,
} from '@/components/ui/chart';
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts';

export type InsightTopic = 'saude' | 'bem_estar' | 'carreira' | 'financas';

export interface InsightMetricProps {
  title: string;
  Icon: React.ElementType;
  score: number | undefined;
  loading: boolean;
  colorVar: string;
  onClick: () => void;
  diagnosis?: string;
  history?: { value: number }[];
  topic: InsightTopic;
}

export const InsightMetric = ({
  title,
  Icon,
  score,
  loading,
  colorVar,
  onClick,
  diagnosis: staticDiagnosis,
  history,
  topic,
}: InsightMetricProps) => {
  const isCritical = score !== undefined && score < 20;

  const componentColorVar = isCritical ? 'destructive' : colorVar;
  const sparklineColorVar = isCritical ? 'destructive' : colorVar;

  const chartData = useMemo(() => {
    if (!history || history.length === 0) {
      return [{ value: 0 }, { value: 0 }];
    }
    return history;
  }, [history]);

  const trend = useMemo(() => {
    if (!history || history.length < 2 || score === undefined) {
      return { icon: null, delta: null };
    }
    const lastValue = history[history.length - 1].value;
    const prevValue = history[history.length - 2]?.value;
    
    if (prevValue === undefined) {
      return { icon: null, delta: null };
    }
    const delta = lastValue - prevValue;

    if (delta > 2) {
      return { icon: <ArrowUp className="h-2.5 w-2.5 sm:h-4 sm:w-4 text-chart-1" />, delta };
    }
    if (delta < -2) {
      return { icon: <ArrowDown className="h-2.5 w-2.5 sm:h-4 sm:w-4 text-destructive" />, delta };
    }
    return { icon: <Minus className="h-2.5 w-2.5 sm:h-4 sm:w-4 text-chart-2" />, delta };
  }, [history, score]);
  
  const { icon: trendIcon } = trend;

  const getTrendDiagnosis = () => {
      if (score === undefined || score === 0) return "Aguardando...";
      const baseDiagnosis = staticDiagnosis?.split('.')[0] || "Mantenha o foco";
      return baseDiagnosis;
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={cn(
        'group flex w-full max-w-[65px] sm:max-w-xs mx-auto flex-col items-center space-y-1 sm:space-y-4 text-center transition-all duration-300 hover:scale-105 disabled:opacity-50',
        isCritical && 'rounded-lg border-2 border-destructive animate-pulse p-1'
      )}
    >
      <div
        className="relative rounded-full p-1.5 sm:p-3 mb-0.5"
        style={{
          '--component-color-var': `var(--${componentColorVar})`,
          boxShadow: '0 0 10px hsl(var(--component-color-var) / 0.3)',
          backgroundColor: 'hsl(var(--component-color-var) / 0.1)',
        } as React.CSSProperties}
      >
        <Icon className="relative h-4 w-4 sm:h-7 sm:w-7" style={{ color: `hsl(var(--${componentColorVar}))` }} />
      </div>

      <h3 className="font-headline text-[8px] sm:text-xl font-bold text-foreground/90 tracking-tight uppercase">{title}</h3>
      
      <div className="h-6 sm:h-16 w-full max-w-16 sm:max-w-48 overflow-hidden">
        {loading ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <ChartContainer
            className="aspect-auto h-full w-full"
            config={{
              value: { label: 'Nível', color: `hsl(var(--${sparklineColorVar}))` },
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 1, right: 1, left: 1, bottom: 1 }}>
                <defs>
                  <linearGradient id={`fill-grad-${topic}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={`hsl(var(--${sparklineColorVar}))`} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={`hsl(var(--${sparklineColorVar}))`} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <YAxis domain={[0, 100]} hide />
                <Area
                  dataKey="value"
                  type="natural"
                  fill={`url(#fill-grad-${topic})`}
                  stroke={`hsl(var(--${sparklineColorVar}))`}
                  strokeWidth={2}
                  dot={false}
                  animationDuration={2000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        )}
      </div>

      {loading || score === undefined ? (
        <Skeleton className="h-4 w-8 sm:h-10 sm:w-20" />
      ) : (
        <div className="flex items-end gap-0.5">
          {trendIcon}
          <p
            className="font-headline text-[11px] sm:text-4xl"
            style={{
              '--component-color-var': `var(--${componentColorVar})`,
              color: `hsl(var(--${componentColorVar}))`,
              textShadow: '0 0 4px hsl(var(--component-color-var) / 0.3)',
            } as React.CSSProperties}
          >
            {Math.round(score)}
          </p>
        </div>
      )}

      <div className="w-full px-0.5 hidden sm:block">
        {!loading && (
          <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight line-clamp-2">
            {isCritical ? `AÇÃO CRÍTICA!` : getTrendDiagnosis()}
          </p>
        )}
      </div>
    </button>
  );
};