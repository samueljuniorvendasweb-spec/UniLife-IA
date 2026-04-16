
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';

interface PerformanceChartProps {
  data: {
    date: string;
    vitality?: number;
    wellness?: number;
    focus?: number;
    financialHealth?: number;
  }[];
}

const chartConfig = {
  vitality: {
    label: 'Saúde',
    color: 'hsl(var(--chart-1))',
  },
  wellness: {
    label: 'Bem-estar',
    color: 'hsl(var(--chart-2))',
  },
  focus: {
    label: 'Carreira',
    color: 'hsl(var(--chart-3))',
  },
  financialHealth: {
    label: 'Finanças',
    color: 'hsl(var(--chart-4))',
  },
};

export function PerformanceChart({ data }: PerformanceChartProps) {
  const hasData = data && data.length > 0;

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle className="font-headline text-lg sm:text-2xl">Histórico de Performance</CardTitle>
        <CardDescription className="text-xs sm:text-sm">Resultados das suas últimas análises sistêmicas</CardDescription>
      </CardHeader>
      <CardContent className="p-2 sm:p-6">
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          {hasData ? (
            <LineChart
              data={data}
              margin={{
                top: 5,
                right: 20,
                left: 10,
                bottom: 5,
              }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.1} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={10}
                stroke="currentColor"
                opacity={0.5}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                domain={[0, 100]}
                fontSize={10}
                stroke="currentColor"
                opacity={0.5}
                width={30}
              />
              <ChartTooltip
                cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <ChartLegend content={<ChartLegendContent />} className="text-[10px] sm:text-xs flex-wrap justify-center mt-4" />
              <Line
                dataKey="vitality"
                type="natural"
                stroke="hsl(var(--chart-1))"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--background))' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                connectNulls
                animationDuration={2000}
              />
              <Line
                dataKey="wellness"
                type="natural"
                stroke="hsl(var(--chart-2))"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--background))' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                connectNulls
                animationDuration={2000}
              />
              <Line
                dataKey="focus"
                type="natural"
                stroke="hsl(var(--chart-3))"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--background))' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                connectNulls
                animationDuration={2000}
              />
               <Line
                dataKey="financialHealth"
                type="natural"
                stroke="hsl(var(--chart-4))"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--background))' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                connectNulls
                animationDuration={2000}
              />
            </LineChart>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg bg-muted/5">
              <p className="text-sm font-medium text-muted-foreground">
                Sincronização em andamento...
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Realize uma análise para visualizar sua curva de performance sistêmica.
              </p>
            </div>
          )}
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
