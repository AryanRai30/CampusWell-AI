import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  HeartHandshake,
  Lock,
  Minus,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  EARLY_WARNING_THRESHOLD_DOCS,
  fetchGeminiEarlyWarningExplanation,
} from '../services/earlyWarningEngine';
import { StudentConsentState } from '../services/wellbeingStore';
import {
  CounselorCaseWorkflow,
  StudentEarlyWarningRecord,
  TrendDirection,
  UserRole,
  WarningExplanation,
  WarningLevel,
} from '../types/wellbeing';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { WarningBadge } from '../components/ui/WarningBadge';

interface EarlyWarningPageProps {
  userRole: UserRole;
  studentRecord: StudentEarlyWarningRecord | null;
  studentConsent: StudentConsentState;
  sharedRecords: StudentEarlyWarningRecord[];
  counts: { total: number; green: number; yellow: number; red: number };
  aggregateTrends: {
    worsening: number;
    stable: number;
    improving: number;
    supportRequests: number;
  };
  privateOnlyCount: number;
  followUpByStudentCode: Record<string, CounselorCaseWorkflow>;
  onGoToCounselor: () => void;
  onGoToCheckIn: () => void;
  onSwitchToCounselorRole: () => void;
  isLoading: boolean;
  isEmptyPreview: boolean;
}

const WARNING_CHART_COLOR: Record<WarningLevel, string> = {
  GREEN: '#0D9488',
  YELLOW: '#D97706',
  RED: '#DC2626',
};

function renderTrendBadge(direction: TrendDirection, stressDelta: number) {
  if (direction === 'Worsening') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Worsening
          {stressDelta !== 0 ? ` (${stressDelta > 0 ? `+${stressDelta}` : stressDelta} stress)` : ''}
        </span>
      </span>
    );
  }
  if (direction === 'Improving') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 whitespace-nowrap">
        <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Improving
          {stressDelta !== 0 ? ` (${stressDelta > 0 ? `+${stressDelta}` : stressDelta} stress)` : ''}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{direction}</span>
    </span>
  );
}

export const EarlyWarningPage: React.FC<EarlyWarningPageProps> = ({
  userRole,
  studentRecord,
  studentConsent,
  sharedRecords,
  counts,
  aggregateTrends,
  privateOnlyCount,
  followUpByStudentCode,
  onGoToCounselor,
  onGoToCheckIn,
  onSwitchToCounselorRole,
  isLoading,
  isEmptyPreview,
}) => {
  const [levelFilter, setLevelFilter] = useState<'ALL' | WarningLevel>('ALL');
  const [originFilter, setOriginFilter] = useState<'all' | 'real' | 'demo'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedRecord, setInspectedRecord] = useState<StudentEarlyWarningRecord | null>(null);

  // Cache Gemini explanations keyed by `${studentCode}-${latestCheckIn.id}-${audience}`
  const [aiExplanations, setAiExplanations] = useState<Record<string, WarningExplanation>>({});
  const [aiLoadingKey, setAiLoadingKey] = useState<string | null>(null);
  const [aiErrorByKey, setAiErrorByKey] = useState<Record<string, string>>({});

  // Counselor table strictly receives consent-shared records only
  const visibleRecords = isEmptyPreview ? [] : sharedRecords;
  const visibleCounts = isEmptyPreview
    ? { total: 0, green: 0, yellow: 0, red: 0 }
    : counts;
  const trendCounts = isEmptyPreview
    ? { worsening: 0, stable: 0, improving: 0, supportRequests: 0 }
    : aggregateTrends;

  const distributionData = useMemo(
    () => [
      { level: 'GREEN' as WarningLevel, name: 'Green – Normal', count: visibleCounts.green, fill: '#0D9488' },
      { level: 'YELLOW' as WarningLevel, name: 'Yellow – Attention', count: visibleCounts.yellow, fill: '#D97706' },
      { level: 'RED' as WarningLevel, name: 'Red – Priority', count: visibleCounts.red, fill: '#DC2626' },
    ],
    [visibleCounts]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleRecords.filter((rec) => {
      if (levelFilter !== 'ALL' && rec.warningLevel !== levelFilter) return false;
      if (originFilter === 'real' && rec.isDemoRecord) return false;
      if (originFilter === 'demo' && !rec.isDemoRecord) return false;
      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.studentCode.toLowerCase().includes(q) ||
        rec.department.toLowerCase().includes(q) ||
        rec.triggeredReasons.some((reason) => reason.toLowerCase().includes(q))
      );
    });
  }, [visibleRecords, levelFilter, originFilter, searchQuery]);

  const handleRequestGeminiExplanation = async (
    record: StudentEarlyWarningRecord,
    audience: 'student' | 'counselor'
  ) => {
    const cacheKey = `${record.studentCode}-${record.latestCheckIn.id}-${audience}`;
    setAiLoadingKey(cacheKey);
    setAiErrorByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });

    const result = await fetchGeminiEarlyWarningExplanation({ record, audience });
    setAiLoadingKey(null);

    if (result.ok) {
      setAiExplanations((prev) => ({ ...prev, [cacheKey]: result.data }));
    } else {
      setAiErrorByKey((prev) => ({ ...prev, [cacheKey]: result.errorMessage }));
    }
  };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const activeInspectorAudience: 'student' | 'counselor' =
    userRole === 'counselor' ? 'counselor' : 'student';

  const getActiveExplanation = (
    record: StudentEarlyWarningRecord,
    audience: 'student' | 'counselor'
  ) => {
    const cacheKey = `${record.studentCode}-${record.latestCheckIn.id}-${audience}`;
    const fallback =
      audience === 'student'
        ? record.ruleBasedStudentExplanation
        : record.ruleBasedCounselorExplanation;
    return {
      cacheKey,
      explanation: aiExplanations[cacheKey] ?? fallback,
      errorMessage: aiErrorByKey[cacheKey],
      isLoadingAi: aiLoadingKey === cacheKey,
    };
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Track 02 · Explainable Support Priority System ·{' '}
            {userRole === 'counselor' ? 'Authorized Counselor View' : 'Student Privacy View'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            AI Early Warning System
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Analyzes multi-check-in mood, stress, sleep, and counselor support requests using
            transparent rules with optional Gemini AI explanations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button variant="secondary" onClick={onGoToCheckIn}>
            Log New Check-in
          </Button>
          {userRole === 'counselor' ? (
            <Button variant="primary" onClick={onGoToCounselor}>
              <span>Counselor Care Queue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button variant="teal" onClick={onSwitchToCounselorRole}>
              <span>Switch to Counselor View</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Non-Diagnostic Safety Statement */}
      <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-4 flex items-start gap-3.5">
        <ShieldCheck className="h-4 w-4 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-slate-600 leading-relaxed">
          <strong className="font-semibold text-slate-900">
            Support priority indicator — not a medical diagnostic tool:
          </strong>{' '}
          Green, Yellow, and Red levels indicate campus support priorities based on voluntary
          check-in trends. CampusWell AI does not diagnose clinical mental-health conditions or
          predict medical outcomes. Anyone in immediate danger should contact emergency services
          (<strong className="font-mono text-slate-900">911</strong>), the{' '}
          <strong className="font-mono text-slate-900">988</strong> Lifeline, or the 24/7 Student
          Care Line at <strong className="font-mono text-slate-900">(555) 234-9900</strong>.
        </p>
      </div>

      {/* Top 4-Column Summary KPI Strip */}
      <Card padding="none">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Total Analyzed Records</p>
            <p className="font-mono text-3xl font-semibold text-slate-950 tabular-nums mt-2">
              {visibleCounts.total}
            </p>
            <p className="text-xs text-slate-600 mt-2">
              Anonymized campus totals ({isEmptyPreview ? 0 : privateOnlyCount} private-only)
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Green – Normal</p>
            <p className="font-mono text-3xl font-semibold text-teal-700 tabular-nums mt-2">
              {visibleCounts.green}
            </p>
            <p className="text-xs text-slate-600 mt-2 tabular-nums">
              {visibleCounts.total > 0
                ? `${Math.round((visibleCounts.green / visibleCounts.total) * 100)}% of analyzed cohort`
                : 'No records analyzed'}
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Yellow – Needs Attention</p>
            <p className="font-mono text-3xl font-semibold text-amber-700 tabular-nums mt-2">
              {visibleCounts.yellow}
            </p>
            <p className="text-xs text-slate-600 mt-2">
              Moderate strain or worsening pattern
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Red – Priority Follow-up</p>
            <p className="font-mono text-3xl font-semibold text-red-700 tabular-nums mt-2">
              {visibleCounts.red}
            </p>
            <p className="text-xs text-slate-600 mt-2 tabular-nums">
              {trendCounts.supportRequests} explicit counselor support request
              {trendCounts.supportRequests === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </Card>

      {/* Visual Analytics Row: Distribution Chart + Trend Overview */}
      {!isEmptyPreview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Campus Support Priority Distribution
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {userRole === 'counselor'
                    ? 'Click any bar to filter the analyzed student list below'
                    : 'Anonymized campus-wide distribution across Green, Yellow, and Red tiers'}
                </p>
              </div>
              {userRole === 'counselor' && levelFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setLevelFilter('ALL')}
                  className="text-xs font-semibold text-[#0369A1] hover:text-[#075985] cursor-pointer whitespace-nowrap"
                >
                  Clear filter
                </button>
              )}
            </div>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={distributionData}
                  margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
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
                    formatter={(value: unknown) => [`${value} students`, 'Count']}
                  />
                  <Bar
                    dataKey="count"
                    radius={[6, 6, 0, 0]}
                    barSize={54}
                    onClick={(_entry, index) => {
                      const clicked = distributionData[index]?.level;
                      if (userRole === 'counselor' && clicked) {
                        setLevelFilter((prev) => (prev === clicked ? 'ALL' : clicked));
                      }
                    }}
                    className={userRole === 'counselor' ? 'cursor-pointer' : ''}
                  >
                    {distributionData.map((item) => (
                      <Cell key={item.level} fill={item.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950 mb-1">
                Multi-Check-in Trend Signals
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Comparing each student’s latest check-in against their previous reflection
              </p>

              <dl className="divide-y divide-slate-200/80 text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-600 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-amber-700" aria-hidden="true" />
                    <span>Worsening Wellbeing Trends</span>
                  </dt>
                  <dd className="font-mono font-semibold text-amber-700 tabular-nums">
                    {trendCounts.worsening}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-600 flex items-center gap-2">
                    <Minus className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <span>Stable / Baseline Trends</span>
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {trendCounts.stable}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-600 flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Improving / Recovering Trends</span>
                  </dt>
                  <dd className="font-mono font-semibold text-teal-700 tabular-nums">
                    {trendCounts.improving}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-600 flex items-center gap-2">
                    <HeartHandshake className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
                    <span>Direct Counselor Requests</span>
                  </dt>
                  <dd className="font-mono font-semibold text-[#0369A1] tabular-nums">
                    {trendCounts.supportRequests}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="text-xs text-slate-500 pt-4 mt-4 border-t border-slate-200/80 leading-relaxed">
              Every explicit request to speak with a counselor is automatically prioritized as Red
              so human support is never delayed by numerical averages.
            </p>
          </Card>
        </div>
      )}

      {/* Role-Gated Detail Area: Authorized Counselor Table OR Private Student Indicator */}
      {userRole === 'counselor' ? (
        <Card padding="none">
          <div className="px-6 py-5 border-b border-slate-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Consent-Shared Student Early Warning Records
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authorized counselors only · {isEmptyPreview ? 0 : privateOnlyCount} private-only
                  record{privateOnlyCount === 1 ? '' : 's'} withheld from identifiable view
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {filteredRecords.length} of {visibleRecords.length} shared shown
              </span>
            </div>

            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student, ID, department, or warning reason..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                  role="group"
                  aria-label="Filter by warning level"
                >
                  {(
                    [
                      { id: 'ALL', label: 'All' },
                      { id: 'RED', label: 'Red' },
                      { id: 'YELLOW', label: 'Yellow' },
                      { id: 'GREEN', label: 'Green' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLevelFilter(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        levelFilter === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                  role="group"
                  aria-label="Filter by record source"
                >
                  {(
                    [
                      { id: 'all', label: 'All Records' },
                      { id: 'real', label: 'Real Submitted' },
                      { id: 'demo', label: 'Demo Only' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOriginFilter(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        originFilter === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={ShieldAlert}
                title="No matching early warning records"
                description={
                  originFilter === 'real'
                    ? 'No real student has consented to counselor sharing yet. Check-ins marked "No, I don\'t need a counselor" remain private in the student\'s own portal.'
                    : 'Adjust your warning level filter or search term to view consent-shared student records.'
                }
                actionLabel={originFilter === 'real' ? 'Complete a Check-in' : 'Reset Filters'}
                onAction={() => {
                  if (originFilter === 'real') {
                    onGoToCheckIn();
                  } else {
                    setLevelFilter('ALL');
                    setOriginFilter('all');
                    setSearchQuery('');
                  }
                }}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-4">Student & Source</th>
                    <th className="py-3 px-4">Warning Level</th>
                    <th className="py-3 px-4">Primary Reasons</th>
                    <th className="py-3 px-4">Latest Check-in</th>
                    <th className="py-3 px-4">Trend</th>
                    <th className="py-3 px-4">Recommended Next Action</th>
                    <th className="py-3 pl-4 pr-6 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-sm">
                  {filteredRecords.map((rec) => {
                    const workflowStage =
                      followUpByStudentCode[rec.studentCode]?.stage ?? 'Needs Outreach';
                    return (
                      <tr key={rec.studentCode} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-6 pr-4 align-middle whitespace-nowrap">
                          <p className="font-semibold text-slate-900">{rec.studentName}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            <span className="font-mono">{rec.studentCode}</span> · {rec.department}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              rec.isDemoRecord
                                ? 'text-slate-400'
                                : 'text-teal-700 font-semibold'
                            }`}
                          >
                            {rec.isDemoRecord ? 'Demo Data' : 'Real Student Submission'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                          <WarningBadge level={rec.warningLevel} size="sm" />
                          <p className="font-mono text-[11px] text-slate-500 tabular-nums mt-1">
                            Stress {rec.latestCheckIn.stress}/10 · {rec.latestCheckIn.moodLabel}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Follow-up Stage:{' '}
                            <span className="font-medium text-slate-700">{workflowStage}</span>
                          </p>
                        </td>

                        <td className="py-3.5 px-4 align-middle max-w-[260px]">
                          <p className="text-xs text-slate-800 leading-relaxed">
                            {rec.triggeredReasons[0]}
                          </p>
                          {rec.triggeredReasons.length > 1 && (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              + {rec.triggeredReasons.length - 1} additional signal
                              {rec.triggeredReasons.length - 1 === 1 ? '' : 's'}
                            </p>
                          )}
                        </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <p className="font-mono text-xs text-slate-900 tabular-nums">
                          {rec.latestCheckIn.date}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {rec.latestCheckIn.time}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        {renderTrendBadge(rec.trend.direction, rec.trend.stressDelta)}
                      </td>

                      <td className="py-3.5 px-4 align-middle text-xs text-slate-700 max-w-[200px]">
                        {rec.recommendedActionShort}
                      </td>

                      <td className="py-3.5 pl-4 pr-6 align-middle text-right whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setInspectedRecord(rec)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Inspect</span>
                        </Button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        /* Privacy-Protected Student View: Only shows logged-in student's own analysis */
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200/90 bg-sky-50/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Lock className="h-4 w-4 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong className="font-semibold text-slate-900">
                  Student privacy protection active:
                </strong>{' '}
                You can view only your own personal wellbeing indicator and anonymized campus
                totals. Identifiable student alerts are restricted to authorized counselors.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={onSwitchToCounselorRole}>
              Preview Counselor Access
            </Button>
          </div>

          {studentRecord && !isEmptyPreview ? (
            (() => {
              const { explanation, errorMessage, isLoadingAi } = getActiveExplanation(
                studentRecord,
                'student'
              );
              return (
                <Card className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-slate-500">
                        Your Personal Wellbeing Indicator ·{' '}
                        {studentRecord.isDemoRecord
                          ? 'Sample Data'
                          : 'Based on Your Real Submissions'}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-display text-xl font-bold text-slate-950">
                          {studentRecord.studentFriendlyLabel}
                        </h2>
                        <WarningBadge level={studentRecord.warningLevel} size="md" />
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                        <span>
                          {studentConsent.hasGrantedCounselorConsent
                            ? `Shared with authorized counselors (${
                                studentConsent.sharePriorHistory
                                  ? 'relevant check-in history included'
                                  : 'consented check-ins only'
                              })`
                            : 'Private to your Student Portal (not sent to Counselor Dashboard)'}
                        </span>
                      </p>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isLoadingAi}
                      onClick={() => handleRequestGeminiExplanation(studentRecord, 'student')}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                      <span>
                        {isLoadingAi
                          ? 'Generating AI Summary...'
                          : explanation.source === 'gemini'
                          ? 'Refresh Gemini Explanation'
                          : 'Generate Gemini AI Explanation'}
                      </span>
                    </Button>
                  </div>

                  {errorMessage && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3.5 py-2.5">
                      {errorMessage}
                    </p>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-teal-700">
                      {explanation.source === 'gemini'
                        ? `Empathetic Summary · Generated by Gemini AI (${explanation.model})`
                        : 'Empathetic Summary · Verified Rule-Based Analysis'}
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {explanation.explanation}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200/80">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 mb-2">
                        What Changed Since Your Prior Check-in
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed mb-2">
                        {studentRecord.trend.whatChanged}
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {studentRecord.trend.whyItMatters}
                      </p>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 mb-2">
                        Recommended Next Steps
                      </h3>
                      <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                        {explanation.recommendedNextSteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Card>
              );
            })()
          ) : (
            <EmptyState
              icon={ShieldAlert}
              title="No personal check-ins to analyze yet"
              description="Complete a voluntary check-in to generate your personal wellbeing trend and support summary."
              actionLabel="Complete a Check-in"
              onAction={onGoToCheckIn}
            />
          )}
        </div>
      )}

      {/* Transparent Thresholds & Explainability Documentation */}
      <Card padding="none">
        <div className="px-6 py-5 border-b border-slate-200/80">
          <h2 className="font-display text-base font-semibold text-slate-950">
            Transparent Early Warning Thresholds
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Rule-based criteria always determine warning levels reliably even if Gemini AI is unavailable
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
          {EARLY_WARNING_THRESHOLD_DOCS.map((doc) => (
            <div key={doc.level} className="p-6 space-y-3">
              <WarningBadge level={doc.level} size="sm" />
              <p className="text-xs text-slate-600 leading-relaxed">{doc.summary}</p>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {doc.criteria.map((criterion) => (
                  <li key={criterion}>{criterion}</li>
                ))}
              </ul>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                <strong className="font-medium text-slate-800">Action:</strong>{' '}
                {doc.recommendedResponse}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Detailed Record Analysis & Gemini Explanation Modal */}
      <Modal
        open={Boolean(inspectedRecord)}
        onClose={() => setInspectedRecord(null)}
        maxWidthClass="max-w-2xl"
        title={
          inspectedRecord
            ? `${inspectedRecord.studentName} (${inspectedRecord.studentCode})`
            : 'Early Warning Analysis'
        }
        subtitle={
          inspectedRecord
            ? `${inspectedRecord.department} · ${inspectedRecord.year} · ${
                inspectedRecord.isDemoRecord ? 'Demo Data' : 'Real Student Submission'
              }`
            : undefined
        }
      >
        {inspectedRecord &&
          (() => {
            const { explanation, errorMessage, isLoadingAi } = getActiveExplanation(
              inspectedRecord,
              activeInspectorAudience
            );
            const inspectedWorkflowStage =
              followUpByStudentCode[inspectedRecord.studentCode]?.stage ?? 'Needs Outreach';
            return (
              <div className="space-y-6">
                {/* Urgent Safety Banner if triggered */}
                {inspectedRecord.urgentSafetyFlag && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-1.5">
                    <p className="text-sm font-semibold text-red-900 flex items-center gap-2">
                      <PhoneCall className="h-4 w-4 text-red-700" aria-hidden="true" />
                      <span>Immediate Human & Emergency Support Priority</span>
                    </p>
                    <p className="text-xs text-red-800 leading-relaxed">
                      Urgent safety phrasing was detected in the latest check-in. Do not rely on
                      automated analysis alone—follow immediate human outreach protocol and
                      24/7 Student Care Line (555) 234-9900 / 988 / 911 guidance.
                    </p>
                  </div>
                )}

                {/* Top Status & Trend Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <WarningBadge level={inspectedRecord.warningLevel} size="md" />
                      {userRole === 'counselor' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                          Follow-up Stage: {inspectedWorkflowStage}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Latest check-in:{' '}
                      <span className="font-mono text-slate-800 tabular-nums">
                        {inspectedRecord.latestCheckIn.date} · {inspectedRecord.latestCheckIn.time}
                      </span>
                    </p>
                  </div>

                  {renderTrendBadge(
                    inspectedRecord.trend.direction,
                    inspectedRecord.trend.stressDelta
                  )}
                </div>

                {/* Multi-check-in Mini Chart */}
                <div>
                  <p className="text-xs font-semibold text-slate-900 mb-2">
                    Stress Level Trajectory Across Check-ins (1–10)
                  </p>
                  <div className="h-[160px] w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={inspectedRecord.checkInHistory.map((c) => ({
                          label: c.label,
                          stress: c.stress,
                          mood: c.moodLabel,
                          sleep: c.sleepQuality,
                        }))}
                        margin={{ top: 6, right: 12, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 10]}
                          ticks={[0, 5, 10]}
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#CBD5E1',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="stress"
                          name="Stress (1–10)"
                          stroke={WARNING_CHART_COLOR[inspectedRecord.warningLevel]}
                          strokeWidth={2.4}
                          dot={{ r: 4, fill: WARNING_CHART_COLOR[inspectedRecord.warningLevel] }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Trend Analysis: What Changed & Why It Matters */}
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Trend Comparison (Previous vs. Current Check-in)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700">
                    <div>
                      <span className="text-slate-500 block">Stress Change</span>
                      <span className="font-medium">{inspectedRecord.trend.stressSummary}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Mood Change</span>
                      <span className="font-medium">{inspectedRecord.trend.moodSummary}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Sleep Change</span>
                      <span className="font-medium">{inspectedRecord.trend.sleepSummary}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 pt-2 border-t border-slate-200/70 leading-relaxed">
                    <strong className="text-slate-800">Why it matters:</strong>{' '}
                    {inspectedRecord.trend.whyItMatters}
                  </p>
                </div>

                {/* AI / Rule-Based Explanation Block */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Empathetic Warning Explanation
                      </p>
                      <p className="text-[11px] text-teal-700">
                        {explanation.source === 'gemini'
                          ? `Generated by Gemini AI (${explanation.model})`
                          : 'Verified Rule-Based Analysis'}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isLoadingAi}
                      onClick={() =>
                        handleRequestGeminiExplanation(inspectedRecord, activeInspectorAudience)
                      }
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                      <span>
                        {isLoadingAi
                          ? 'Generating...'
                          : explanation.source === 'gemini'
                          ? 'Regenerate with Gemini'
                          : 'Generate Gemini AI Explanation'}
                      </span>
                    </Button>
                  </div>

                  {errorMessage && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errorMessage}</span>
                    </p>
                  )}

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {explanation.explanation}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-900">Contributing Factors</p>
                      <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                        {explanation.contributingFactors.map((factor) => (
                          <li key={factor}>{factor}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-900">Recommended Next Steps</p>
                      <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                        {explanation.recommendedNextSteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                    <p className="text-xs font-semibold text-slate-900">
                      Relevant University Support Resources
                    </p>
                    <ul className="space-y-1 text-xs text-[#0369A1]">
                      {explanation.relevantResources.map((res) => (
                        <li key={res}>{res}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Consent-Gated Reflection Note */}
                <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-1">
                  <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <span>Student Reflection Note (Consent-Controlled)</span>
                  </p>
                  {inspectedRecord.counselorConsent ||
                  inspectedRecord.latestCheckIn.requestedSupport ? (
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {inspectedRecord.latestCheckIn.note
                        ? `“${inspectedRecord.latestCheckIn.note}”`
                        : 'Student did not include an optional written comment.'}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 italic">
                      Private student comment withheld because counselor sharing consent is not
                      enabled for this student. Only structured indicators are shown.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200/80">
                  <Button variant="primary" size="sm" onClick={() => setInspectedRecord(null)}>
                    Close Analysis
                  </Button>
                </div>
              </div>
            );
          })()}
      </Modal>
    </div>
  );
};
