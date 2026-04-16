'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useMemo } from 'react';
import { Zap, ShieldCheck, RefreshCcw, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface IntegrationSignal {
  name: string;
  status: 'connected' | 'syncing' | 'error' | 'captcha' | 'idle';
  analysis: 'good' | 'warning' | 'bad';
  metricLabel: string;
  message: string;
}

interface LifeBalanceChartProps {
  data: {
    pillar: string;
    entries: number;
  }[];
  integrations?: IntegrationSignal[];
}

const chartConfig = {
  entries: { label: 'Entradas' },
  Saúde: { label: 'Saúde', color: 'hsl(var(--chart-1))' },
  'Bem-estar': { label: 'Bem-estar', color: 'hsl(var(--chart-2))' },
  Finanças: { label: 'Finanças', color: 'hsl(var(--chart-4))' },
  'Carreira Profissional': { label: 'Carreira', color: 'hsl(var(--chart-3))' },
};

export function LifeBalanceChart({ data, integrations = [] }: LifeBalanceChartProps) {
  const totalEntries = useMemo(() => data.reduce((acc, curr) => acc + curr.entries, 0), [data]);

  return (
    <Card className="overflow-hidden border-primary/10 bg-background/50 backdrop-blur-xl">
      <CardHeader className="p-4 sm:p-6 text-center sm:text-left">
        <CardTitle className="font-headline text-lg sm:text-2xl">Balanço de Vida</CardTitle>
        <CardDescription className="text-xs sm:text-sm">Distribuição de entradas e saúde de sinais externos.</CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square h-[180px] sm:h-[220px] w-full"
        >
          {totalEntries > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                <Pie data={data} dataKey="entries" nameKey="pillar" innerRadius="45%" outerRadius="75%" strokeWidth={2}>
                  {data.map((entry) => (
                    <Cell key={`cell-${entry.pillar}`} fill={`var(--color-${entry.pillar.replace(/ /g, '-')})`} className="stroke-border hover:opacity-80 transition-opacity" />
                  ))}
                </Pie>
                <ChartLegend content={<ChartLegendContent nameKey="pillar" />} className="flex-wrap gap-x-2 gap-y-1 justify-center text-[8px] sm:text-xs mt-4" />
              </PieChart>
            </ResponsiveContainer>
          ) : (
             <div className="flex h-full w-full items-center justify-center text-center text-sm text-muted-foreground p-4 italic">
              Aguardando registros biossociais...
            </div>
          )}
        </ChartContainer>

        <Separator className="my-4 opacity-20" />

        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center gap-1 sm:flex-row sm:justify-between">
            <h4 className="text-[9px] sm:text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-1.5">
              <Zap className="h-3 w-3 animate-pulse text-primary" />
              Sinais Nexus Shadow
            </h4>
            <Badge variant="outline" className="text-[7px] sm:text-[8px] h-4 border-primary/20 text-primary bg-primary/5">
              <ShieldCheck className="mr-1 h-2.5 w-2.5" /> VAULT ATIVO
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {integrations.length > 0 ? integrations.map((app, idx) => (
              <div key={idx} className="flex flex-col gap-1 p-2.5 rounded-lg bg-muted/20 border border-white/5 group hover:border-primary/30 transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "h-1.5 w-1.5 rounded-full animate-pulse",
                      app.analysis === 'good' ? "bg-chart-1" : app.analysis === 'warning' ? "bg-amber-500" : "bg-destructive"
                    )} />
                    <span className="text-[10px] font-bold dark:text-white text-primary uppercase tracking-tight">{app.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {app.status === 'syncing' ? (
                      <RefreshCcw className="h-2.5 w-2.5 animate-spin text-primary" />
                    ) : (
                      <div className="flex items-center gap-1">
                        {app.analysis === 'good' && <CheckCircle2 className="h-2.5 w-2.5 text-chart-1" />}
                        {app.analysis === 'warning' && <AlertTriangle className="h-2.5 w-2.5 text-amber-500" />}
                        {app.analysis === 'bad' && <AlertCircle className="h-2.5 w-2.5 text-destructive" />}
                        <span className={cn(
                          "text-[8px] font-bold uppercase",
                          app.analysis === 'good' ? "text-chart-1" : app.analysis === 'warning' ? "text-amber-500" : "text-destructive"
                        )}>
                          {app.metricLabel}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-[8px] text-muted-foreground italic leading-none pl-3.5 opacity-80">
                  {app.message}
                </p>
              </div>
            )) : (
              <p className="text-[10px] text-center text-muted-foreground py-2 border-2 border-dashed rounded-lg bg-muted/5">Nenhuma simbiose ativa.</p>
            )}
          </div>
          <p className="text-[8px] text-center text-muted-foreground italic opacity-60">
            Métricas de performance baseadas no Shadow Driver.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
