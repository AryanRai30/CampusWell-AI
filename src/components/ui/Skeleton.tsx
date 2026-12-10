import React from 'react';

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading wellbeing dashboard">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-md bg-slate-200/80" />
          <div className="h-4 w-80 rounded-md bg-slate-200/60" />
        </div>
        <div className="h-10 w-44 rounded-lg bg-slate-200/80" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="p-6 space-y-3">
            <div className="h-3.5 w-28 rounded bg-slate-200/70" />
            <div className="h-8 w-20 rounded bg-slate-200/90" />
            <div className="h-3 w-36 rounded bg-slate-200/60" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 p-6 space-y-4">
          <div className="h-5 w-48 rounded bg-slate-200/80" />
          <div className="h-64 w-full rounded-lg bg-slate-100" />
        </div>
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-slate-200/80" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4].map((line) => (
              <div key={line} className="h-12 w-full rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
