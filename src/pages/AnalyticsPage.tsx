import React, { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { DEPARTMENT_PARTICIPATION, WEEKLY_CAMPUS_STATS } from '../data/demoData';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { DashboardSkeleton } from '../components/ui/Skeleton';

interface AnalyticsPageProps {
  isLoading: boolean;
  isEmptyPreview: boolean;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  isLoading,
  isEmptyPreview,
}) => {
  const [range, setRange] = useState<'6w' | '4w'>('6w');

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const seriesData =
    range === '4w' ? WEEKLY_CAMPUS_STATS.slice(-4) : WEEKLY_CAMPUS_STATS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            De-identified Campus Trends · Institutional Overview
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Wellbeing Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Aggregate participation rates and wellbeing shifts across university faculties to guide proactive programming.
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          role="group"
          aria-label="Analytics timeframe"
        >
          <button
            type="button"
            onClick={() => setRange('4w')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              range === '4w'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 4 Weeks
          </button>
          <button
            type="button"
            onClick={() => setRange('6w')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              range === '6w'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            6-Week Term
          </button>
        </div>
      </div>

      {isEmptyPreview ? (
        <EmptyState
          icon={BarChart3}
          title="No aggregate analytics available in empty preview"
          description="Turn off Empty State Preview in Settings to inspect the anonymized campus participation trends and department breakdown."
        />
      ) : (
        <>
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Weekly Check-in Volume & Stability Trend
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Comparing total voluntary check-ins against steady-tier responses across campus
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0369A1]" aria-hidden="true" />
                  <span>Total Check-ins</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0D9488]" aria-hidden="true" />
                  <span>Steady Tier</span>
                </span>
              </div>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={seriesData} margin={{ top: 8, right: 14, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalCheckIns"
                    name="Total Check-ins"
                    stroke="#0369A1"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#0369A1' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="steady"
                    name="Steady Tier"
                    stroke="#0D9488"
                    strokeWidth={2.2}
                    dot={{ r: 4, fill: '#0D9488' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card padding="none">
            <div className="px-6 py-5 border-b border-slate-200/80">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Faculty Participation & Wellbeing Index
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Anonymized faculty-level summaries (minimum 50 students per cohort to protect privacy)
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-4">Department / Faculty</th>
                    <th className="py-3 px-4 text-right">Check-ins (30d)</th>
                    <th className="py-3 px-4 text-right">Participation Rate</th>
                    <th className="py-3 pl-4 pr-6 text-right">Avg Wellbeing Index</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-sm">
                  {DEPARTMENT_PARTICIPATION.map((row) => (
                    <tr key={row.department} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pl-6 pr-4 font-medium text-slate-900">
                        {row.department}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {row.checkIns}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-teal-700 font-medium tabular-nums">
                        {row.participation}%
                      </td>
                      <td className="py-3.5 pl-4 pr-6 text-right font-mono text-xs text-slate-900 font-semibold tabular-nums">
                        {row.avgIndex} / 100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};
