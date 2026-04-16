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
    label: 'Carreira Profissional',
    color: 'hsl(var(--chart-3))',
  },
  financialHealth: {
    label: 'Finanças',
    color: 'hsl(var(--chart-4))',
  },
};

export function PerformanceChart({ data }: PerformanceChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Histórico de Performance</CardTitle>
        <CardDescription>Resultados das suas últimas 7 análises</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          {data && data.length > 1 ? (
            <LineChart
              data={data}
              margin={{
                top: 5,
                right: 10,
                left: -10,
                bottom: 0,
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                domain={[0, 100]}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Line
                dataKey="vitality"
                type="monotone"
                stroke="var(--color-vitality)"
                strokeWidth={2}
                dot={true}
                connectNulls
              />
              <Line
                dataKey="wellness"
                type="monotone"
                stroke="var(--color-wellness)"
                strokeWidth={2}
                dot={true}
                connectNulls
              />
              <Line
                dataKey="focus"
                type="monotone"
                stroke="var(--color-focus)"
                strokeWidth={2}
                dot={true}
                connectNulls
              />
               <Line
                dataKey="financialHealth"
                type="monotone"
                stroke="var(--color-financialHealth)"
                strokeWidth={2}
                dot={true}
                connectNulls
              />
            </LineChart>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-center text-sm text-muted-foreground">
              Execute pelo menos duas análises para ver seu histórico de performance.
            </div>
          )}
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
