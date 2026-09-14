'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardTitle } from '@/components/ui/card';
import {
  RingChart,
  Ring,
  RingCenter,
  Legend,
  LegendItemComponent,
  LegendMarker,
  LegendLabel,
  LegendValue,
  LegendProgress,
  RingDataItem,
} from '@/components/charts';
import { CheckCircle2 } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';

export function OutreachOutcomeRingChart() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const ringData: RingDataItem[] = useMemo(
    () => [
      { label: 'Completed', value: 3840, target: 5640, color: isDark ? '#ffffff' : '#18181b' },
      { label: 'Responded', value: 2420, target: 5640, color: isDark ? '#a1a1aa' : '#71717a' },
      { label: 'Not Responded', value: 1380, target: 5640, color: isDark ? '#52525b' : '#d4d4d8' },
    ],
    [isDark]
  );

  const total = ringData.reduce((acc, curr) => acc + (Number(curr.value) || 0), 0);

  return (
    <Card className="p-5 space-y-4 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-200 dark:border-[#202024] transition-colors">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            <CardTitle className="text-sm font-semibold text-zinc-900 dark:text-white tracking-tight">
              Outcome &amp; Engagement
            </CardTitle>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Responded, not responded &amp; completed sessions
          </p>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
          {total.toLocaleString()} Sessions
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-4 py-1">
        {/* User RingChart Component */}
        <div className="flex items-center justify-center shrink-0">
          <RingChart
            data={ringData}
            hoveredIndex={hoveredIndex}
            onHoverChange={setHoveredIndex}
            size={180}
          >
            {ringData.map((item, i) => (
              <Ring index={i} key={item.label} />
            ))}
            <RingCenter defaultLabel="Sessions" />
          </RingChart>
        </div>

        {/* User Legend Component */}
        <div className="w-full sm:w-auto flex-1 min-w-[220px] max-w-[320px]">
          <Legend
            hoveredIndex={hoveredIndex}
            items={ringData}
            onHoverChange={setHoveredIndex}
          >
            <LegendItemComponent>
              <LegendMarker />
              <LegendLabel />
              <LegendValue showPercentage />
              <LegendProgress />
            </LegendItemComponent>
          </Legend>
        </div>
      </div>
    </Card>
  );
}
