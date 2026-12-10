import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ClipboardCheck,
  Clock,
  CloudRain,
  Eye,
  Frown,
  HeartHandshake,
  Lock,
  MapPin,
  Meh,
  Phone,
  PhoneCall,
  Smile,
  SmilePlus,
  Sparkles,
} from 'lucide-react';
import { SUPPORT_RESOURCES } from '../data/demoData';
import { fetchGeminiEarlyWarningExplanation } from '../services/earlyWarningEngine';
import { StudentConsentState } from '../services/wellbeingStore';
import {
  CheckInEntry,
  ContactChannelOption,
  MoodOption,
  StudentEarlyWarningRecord,
  StudentProfile,
  SupportResource,
  WarningExplanation,
  WellbeingStatus,
} from '../types/wellbeing';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { SemanticTone, StatusText } from '../components/ui/StatusText';
import { WarningBadge } from '../components/ui/WarningBadge';

interface StudentDashboardProps {
  activeStudent: StudentProfile;
  checkIns: CheckInEntry[];
  earlyWarningRecord: StudentEarlyWarningRecord | null;
  studentConsent: StudentConsentState;
  focusHistorySignal: number;
  onGoToCheckIn: () => void;
  onGoToAssistant: () => void;
  onCreateSupportRequest: (
    topic: string,
    channel: ContactChannelOption,
    note: string,
    sharePriorHistory: boolean
  ) => void;
  isLoading: boolean;
  isEmptyPreview: boolean;
}

const STATUS_META: Record<WellbeingStatus, { tone: SemanticTone; label: string }> = {
  steady: { tone: 'steady', label: 'Steady Balance' },
  moderate: { tone: 'moderate', label: 'Moderate Strain' },
  elevated: { tone: 'elevated', label: 'Needs Extra Support' },
};

const MOOD_ICONS: Record<MoodOption, React.FC<{ className?: string }>> = {
  'Very Happy': SmilePlus,
  Good: Smile,
  Neutral: Meh,
  Stressed: Frown,
  'Very Low': CloudRain,
};

function getStressTone(stress: number): { tone: SemanticTone; label: string; barColor: string } {
  if (stress <= 3) return { tone: 'steady', label: 'Low', barColor: 'bg-teal-600' };
  if (stress <= 6) return { tone: 'neutral', label: 'Moderate', barColor: 'bg-[#0284C7]' };
  if (stress <= 8) return { tone: 'moderate', label: 'Elevated', barColor: 'bg-amber-600' };
  return { tone: 'elevated', label: 'High', barColor: 'bg-red-600' };
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  activeStudent,
  checkIns,
  earlyWarningRecord,
  studentConsent,
  focusHistorySignal,
  onGoToCheckIn,
  onGoToAssistant,
  onCreateSupportRequest,
  isLoading,
  isEmptyPreview,
}) => {
  const isEntrySharedWithCounselor = (entry: CheckInEntry): boolean =>
    Boolean(
      studentConsent.hasGrantedCounselorConsent &&
        (entry.requestedSupport || entry.counselorConsent || studentConsent.sharePriorHistory)
    );
  const [chartMetric, setChartMetric] = useState<'stress' | 'wellbeing'>('stress');
  const [chartScope, setChartScope] = useState<'all' | 'recent'>('all');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'submitted' | 'sample'>('all');

  const [inspectedEntry, setInspectedEntry] = useState<CheckInEntry | null>(null);
  const [selectedResource, setSelectedResource] = useState<SupportResource | null>(null);
  const [directSupportOpen, setDirectSupportOpen] = useState(false);

  const [requestTopic, setRequestTopic] = useState('General Wellbeing Conversation');
  const [requestChannel, setRequestChannel] = useState<ContactChannelOption>('Video Call');
  const [requestNote, setRequestNote] = useState('');
  const [shareHistoryWithRequest, setShareHistoryWithRequest] = useState(true);
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  const [geminiSummaryById, setGeminiSummaryById] = useState<Record<string, WarningExplanation>>(
    {}
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const historyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (focusHistorySignal > 0 && historyRef.current) {
      historyRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusHistorySignal]);

  const visibleCheckIns = isEmptyPreview ? [] : checkIns;
  const submittedEntries = useMemo(
    () => visibleCheckIns.filter((entry) => !entry.isSample),
    [visibleCheckIns]
  );
  const sampleEntries = useMemo(
    () => visibleCheckIns.filter((entry) => entry.isSample),
    [visibleCheckIns]
  );

  const latestCheckIn =
    visibleCheckIns.length > 0 ? visibleCheckIns[visibleCheckIns.length - 1] : null;
  const previousCheckIn =
    visibleCheckIns.length > 1 ? visibleCheckIns[visibleCheckIns.length - 2] : null;

  const chartData = useMemo(() => {
    const slice = chartScope === 'recent' ? visibleCheckIns.slice(-6) : visibleCheckIns;
    return slice.map((item) => ({
      id: item.id,
      label: item.label,
      date: item.date,
      time: item.time,
      stress: item.stress,
      wellbeing: item.wellbeingScore,
      moodLabel: item.moodLabel,
      sleepQuality: item.sleepQuality,
      source: item.isSample ? 'Sample Record' : 'Submitted by You',
    }));
  }, [visibleCheckIns, chartScope]);

  const filteredHistory = useMemo(() => {
    const base =
      historyFilter === 'submitted'
        ? submittedEntries
        : historyFilter === 'sample'
        ? sampleEntries
        : visibleCheckIns;
    return base.slice().reverse();
  }, [visibleCheckIns, submittedEntries, sampleEntries, historyFilter]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const handleOpenResource = (resource: SupportResource) => {
    setSelectedResource(resource);
    setRequestChannel('Video Call');
    setRequestNote('');
    setShareHistoryWithRequest(true);
    setRequestSubmitted(false);
  };

  const handleOpenDirectSupport = () => {
    setRequestTopic('General Wellbeing Conversation');
    setRequestChannel('Video Call');
    setRequestNote('');
    setShareHistoryWithRequest(true);
    setRequestSubmitted(false);
    setDirectSupportOpen(true);
  };

  const handleSubmitResourceConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResource) return;
    onCreateSupportRequest(
      selectedResource.title,
      requestChannel,
      requestNote.trim() || `Requested connection via ${selectedResource.title}.`,
      shareHistoryWithRequest
    );
    setRequestSubmitted(true);
  };

  const handleSubmitDirectSupport = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateSupportRequest(
      requestTopic,
      requestChannel,
      requestNote.trim() || 'Student requested a confidential conversation with a counselor.',
      shareHistoryWithRequest
    );
    setRequestSubmitted(true);
  };

  const latestStressMeta = latestCheckIn ? getStressTone(latestCheckIn.stress) : null;
  const stressDelta =
    latestCheckIn && previousCheckIn ? latestCheckIn.stress - previousCheckIn.stress : 0;

  const activeStudentExplanation = earlyWarningRecord
    ? geminiSummaryById[earlyWarningRecord.latestCheckIn.id] ??
      earlyWarningRecord.ruleBasedStudentExplanation
    : null;

  const handleGenerateStudentAiSummary = async () => {
    if (!earlyWarningRecord) return;
    setAiLoading(true);
    setAiNotice(null);
    const result = await fetchGeminiEarlyWarningExplanation({
      record: earlyWarningRecord,
      audience: 'student',
    });
    setAiLoading(false);
    if (result.ok) {
      setGeminiSummaryById((prev) => ({
        ...prev,
        [earlyWarningRecord.latestCheckIn.id]: result.data,
      }));
    } else {
      setAiNotice(result.errorMessage);
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Student Portal · {activeStudent.department} · {activeStudent.year} · ID{' '}
            <span className="font-mono">{activeStudent.id}</span>
            {activeStudent.isDemoProfile ? ' · Fictional Demo Student' : ''}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Welcome back, {activeStudent.firstName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View your latest wellbeing check-in, follow stress trends over time, and request counselor support whenever you choose.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button variant="secondary" onClick={handleOpenDirectSupport}>
            <HeartHandshake className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>Request Support</span>
          </Button>
          <Button variant="primary" onClick={onGoToCheckIn}>
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            <span>Complete New Check-in</span>
          </Button>
        </div>
      </div>

      {visibleCheckIns.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No wellbeing check-ins recorded yet"
          description="Your personal wellbeing summary, stress trend chart, and check-in history will appear here once you complete your first voluntary check-in."
          actionLabel="Complete Your First Check-in"
          onAction={onGoToCheckIn}
        />
      ) : (
        <>
          {/* Phase 3 Current Wellbeing Indicator & Personalized Support Card */}
          {earlyWarningRecord && activeStudentExplanation && (
            <Card className="space-y-4">
              {earlyWarningRecord.urgentSafetyFlag && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-1.5">
                  <p className="text-sm font-semibold text-red-900 flex items-center gap-2">
                    <PhoneCall className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />
                    <span>Immediate Human Support Is Available Right Now</span>
                  </p>
                  <p className="text-xs text-red-800 leading-relaxed">
                    If you are feeling unsafe or in immediate distress, please connect directly
                    with a person right away: call or text the 24/7 Campus Student Care Line at{' '}
                    <strong className="font-mono">(555) 234-9900</strong>, call or text{' '}
                    <strong className="font-mono">988</strong>, or contact emergency services (
                    <strong className="font-mono">911</strong>).
                  </p>
                </div>
              )}

              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500">
                    Current Wellbeing Indicator · Non-diagnostic support summary
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-display text-lg font-bold text-slate-950">
                      {earlyWarningRecord.studentFriendlyLabel}
                    </h2>
                    <WarningBadge level={earlyWarningRecord.warningLevel} size="md" />
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                    <Lock className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>
                      {studentConsent.hasGrantedCounselorConsent
                        ? `Counselor sharing: Consent granted (${
                            studentConsent.sharePriorHistory
                              ? 'relevant check-in history shared'
                              : 'consented check-ins only'
                          })`
                        : 'Counselor sharing: Private to your Student Portal (not sent to Counselor Dashboard)'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={aiLoading}
                    onClick={handleGenerateStudentAiSummary}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                    <span>
                      {aiLoading
                        ? 'Summarizing...'
                        : activeStudentExplanation.source === 'gemini'
                        ? 'Refresh AI Summary'
                        : 'Get Gemini AI Summary'}
                    </span>
                  </Button>
                  {earlyWarningRecord.warningLevel !== 'GREEN' && (
                    <Button variant="teal" size="sm" onClick={handleOpenDirectSupport}>
                      <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Contact a Counselor</span>
                    </Button>
                  )}
                </div>
              </div>

              {aiNotice && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{aiNotice}</span>
                </p>
              )}

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-teal-700">
                  {activeStudentExplanation.source === 'gemini'
                    ? `Personalized Guidance · Generated by Gemini AI (${activeStudentExplanation.model})`
                    : 'Personalized Guidance · Based on Your Check-in Pattern'}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeStudentExplanation.explanation}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-200/80 text-xs">
                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-900">Recent Trend Overview</p>
                  <p className="text-slate-700 leading-relaxed">
                    {earlyWarningRecord.trend.whatChanged}
                  </p>
                  <p className="text-slate-500 leading-relaxed">
                    {earlyWarningRecord.trend.whyItMatters}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-900">Recommended Support Steps</p>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {activeStudentExplanation.recommendedNextSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          {/* Student Overview Strip */}
          <Card padding="none">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Last Check-in Date</p>
                <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums mt-2">
                  {latestCheckIn!.date}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  <span className="font-mono tabular-nums">{latestCheckIn!.time}</span>
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                  <span
                    className={
                      latestCheckIn!.isSample
                        ? 'text-slate-500'
                        : 'text-teal-700 font-semibold'
                    }
                  >
                    {latestCheckIn!.isSample ? 'Sample record' : 'Submitted by you'}
                  </span>
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Latest Stress Level</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-mono text-3xl font-semibold text-slate-950 tabular-nums">
                    {latestCheckIn!.stress}
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">/ 10</span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <StatusText
                    tone={latestStressMeta!.tone}
                    label={`${latestStressMeta!.label} Stress`}
                  />
                  {previousCheckIn && (
                    <span className="text-slate-400 tabular-nums">
                      ({stressDelta > 0 ? `+${stressDelta}` : stressDelta} vs prev)
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Latest Mood & Sleep</p>
                <p className="font-display text-2xl font-semibold text-[#0369A1] mt-2">
                  {latestCheckIn!.moodLabel}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  Sleep quality: <strong className="font-medium text-slate-900">{latestCheckIn!.sleepQuality}</strong>
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Wellbeing History</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-mono text-3xl font-semibold text-teal-700 tabular-nums">
                    {visibleCheckIns.length}
                  </span>
                  <span className="text-xs text-slate-500">total records</span>
                </div>
                <p className="mt-2 text-xs text-slate-600 tabular-nums">
                  {submittedEntries.length} submitted · {sampleEntries.length} sample
                </p>
              </div>
            </div>
          </Card>

          {/* Main Grid: Interactive Stress Trend Chart + Latest Check-in Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Stress Level Over Time Chart */}
            <Card className="lg:col-span-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-950">
                    {chartMetric === 'stress'
                      ? 'Stress Level Over Time (1–10)'
                      : 'Wellbeing Balance Trend (0–100)'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {chartMetric === 'stress'
                      ? 'Hover over any check-in point to inspect stress rating, mood, and sleep quality'
                      : 'Composite non-diagnostic reflection index across your recorded check-ins'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                    role="group"
                    aria-label="Chart metric"
                  >
                    <button
                      type="button"
                      onClick={() => setChartMetric('stress')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        chartMetric === 'stress'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Stress (1–10)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetric('wellbeing')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        chartMetric === 'wellbeing'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Balance
                    </button>
                  </div>

                  <div
                    className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                    role="group"
                    aria-label="Chart timeframe"
                  >
                    <button
                      type="button"
                      onClick={() => setChartScope('recent')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        chartScope === 'recent'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Last 6
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartScope('all')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        chartScope === 'all'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All
                    </button>
                  </div>
                </div>
              </div>

              <div className="h-[275px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 14, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="stressGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284C7" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0D9488" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={chartMetric === 'stress' ? [0, 10] : [0, 100]}
                      ticks={chartMetric === 'stress' ? [0, 2, 4, 6, 8, 10] : [0, 25, 50, 75, 100]}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const point = payload[0].payload as (typeof chartData)[number];
                        return (
                          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-md text-xs space-y-1">
                            <p className="font-mono font-semibold text-slate-900 tabular-nums">
                              {point.date} · {point.time}
                            </p>
                            <p className="text-slate-600">
                              Mood: <strong className="text-slate-900">{point.moodLabel}</strong>
                            </p>
                            <p className="text-slate-600">
                              Stress Level:{' '}
                              <strong className="font-mono text-[#0369A1] tabular-nums">
                                {point.stress} / 10
                              </strong>
                            </p>
                            <p className="text-slate-600">
                              Sleep Quality: <strong className="text-slate-900">{point.sleepQuality}</strong>
                            </p>
                            <p className="text-[11px] text-teal-700 pt-1 border-t border-slate-100">
                              {point.source}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMetric === 'stress' ? 'stress' : 'wellbeing'}
                      stroke={chartMetric === 'stress' ? '#0369A1' : '#0D9488'}
                      strokeWidth={2.5}
                      fill={
                        chartMetric === 'stress'
                          ? 'url(#stressGradient)'
                          : 'url(#balanceGradient)'
                      }
                      dot={{
                        r: 4,
                        fill: chartMetric === 'stress' ? '#0369A1' : '#0D9488',
                        strokeWidth: 2,
                        stroke: '#FFFFFF',
                      }}
                      activeDot={{
                        r: 6,
                        fill: chartMetric === 'stress' ? '#0369A1' : '#0D9488',
                        strokeWidth: 2,
                        stroke: '#FFFFFF',
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Latest Wellbeing Check-in Summary */}
            <Card className="lg:col-span-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="font-display text-base font-semibold text-slate-950">
                    Latest Check-in Summary
                  </h2>
                  <span
                    className={`text-xs font-medium ${
                      latestCheckIn!.isSample ? 'text-slate-500' : 'text-teal-700'
                    }`}
                  >
                    {latestCheckIn!.isSample ? 'Sample' : 'Submitted'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{latestCheckIn!.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{latestCheckIn!.time}</span>
                </div>

                <dl className="divide-y divide-slate-200/80 text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Mood</dt>
                    <dd className="font-semibold text-slate-900">{latestCheckIn!.moodLabel}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Stress Level</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      {latestCheckIn!.stress} / 10
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Sleep Quality</dt>
                    <dd className="font-semibold text-slate-900">
                      {latestCheckIn!.sleepQuality}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Reflection Status</dt>
                    <dd>
                      <StatusText
                        tone={STATUS_META[latestCheckIn!.status].tone}
                        label={STATUS_META[latestCheckIn!.status].label}
                      />
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Counselor Sharing</dt>
                    <dd className="font-medium text-slate-900">
                      {isEntrySharedWithCounselor(latestCheckIn!)
                        ? 'Shared with Consent'
                        : 'Private Only'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 pt-4 border-t border-slate-200/80">
                  <p className="text-xs font-medium text-slate-500 mb-1.5">Additional Notes</p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {latestCheckIn!.note
                      ? `“${latestCheckIn!.note}”`
                      : 'No additional reflection note was entered for this check-in.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onGoToAssistant}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Support Assistant</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToCheckIn}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] hover:text-[#075985] cursor-pointer whitespace-nowrap"
                >
                  <span>New check-in</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </Card>
          </div>

          {/* Wellbeing History Section */}
          <div ref={historyRef} id="wellbeing-history" className="scroll-mt-20">
            <Card padding="none">
              <div className="px-6 py-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-950">
                    Wellbeing History
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your private log of submitted check-ins alongside sample demonstration records
                  </p>
                </div>

                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
                  role="group"
                  aria-label="Filter wellbeing history records"
                >
                  <button
                    type="button"
                    onClick={() => setHistoryFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      historyFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({visibleCheckIns.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryFilter('submitted')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      historyFilter === 'submitted'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Submitted ({submittedEntries.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryFilter('sample')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      historyFilter === 'sample'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sample ({sampleEntries.length})
                  </button>
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <div className="p-8 text-center">
                  <ClipboardCheck
                    className="h-8 w-8 text-slate-300 mx-auto mb-2.5"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-slate-900">
                    No submitted check-ins yet
                  </p>
                  <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto mb-5 leading-relaxed">
                    You have not submitted your own check-in yet—currently only demonstration
                    sample records are shown. Complete a quick voluntary check-in and it will
                    appear right here and remain saved after refreshing the page.
                  </p>
                  <Button variant="primary" size="sm" onClick={onGoToCheckIn}>
                    Complete Your First Check-in
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="py-3 pl-6 pr-4">Date & Record Type</th>
                        <th className="py-3 px-4">Mood</th>
                        <th className="py-3 px-4">Stress Level</th>
                        <th className="py-3 px-4">Sleep Quality</th>
                        <th className="py-3 px-4">Support Request</th>
                        <th className="py-3 pl-4 pr-6 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-sm">
                      {filteredHistory.map((entry) => {
                        const MoodIcon = MOOD_ICONS[entry.moodLabel];
                        const stressInfo = getStressTone(entry.stress);
                        return (
                          <tr
                            key={entry.id}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3.5 pl-6 pr-4 align-middle whitespace-nowrap">
                              <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {entry.date}{' '}
                                <span className="font-normal text-slate-500">· {entry.time}</span>
                              </p>
                              <p
                                className={`text-xs mt-0.5 ${
                                  entry.isSample
                                    ? 'text-slate-400'
                                    : 'text-teal-700 font-semibold'
                                }`}
                              >
                                {entry.isSample ? 'Sample demo record' : 'Submitted by you'}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                              <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-900">
                                <MoodIcon
                                  className="h-4 w-4 text-[#0369A1] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{entry.moodLabel}</span>
                              </span>
                            </td>

                            <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                              <div className="flex items-center gap-2.5">
                                <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums w-9">
                                  {entry.stress}/10
                                </span>
                                <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                                  <div
                                    className={`h-full rounded-full ${stressInfo.barColor}`}
                                    style={{ width: `${entry.stress * 10}%` }}
                                  />
                                </div>
                                <span className="text-xs text-slate-500">{stressInfo.label}</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-middle text-xs font-medium text-slate-800 whitespace-nowrap">
                              {entry.sleepQuality}
                            </td>

                            <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                              {isEntrySharedWithCounselor(entry) ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1]">
                                  <HeartHandshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>
                                    {entry.requestedSupport
                                      ? 'Shared · Support Requested'
                                      : 'Shared with History Consent'}
                                  </span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                                  <Lock className="h-3 w-3 text-slate-400 shrink-0" aria-hidden="true" />
                                  <span>Private Only</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 pl-4 pr-6 align-middle text-right whitespace-nowrap">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setInspectedEntry(entry)}
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>View</span>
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
          </div>
        </>
      )}

      {/* Privacy & Non-Diagnostic Safeguard Notice */}
      <div className="rounded-xl border border-slate-200/90 bg-white px-6 py-4 flex items-start gap-3.5">
        <Lock className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-slate-600 leading-relaxed">
          <strong className="font-semibold text-slate-900">Your privacy comes first:</strong>{' '}
          All wellbeing check-ins are voluntary and visible only to you. Private student responses
          are never shared with other students, counselor outreach is consent-based, and
          CampusWell AI does not provide clinical or mental-health diagnoses.
        </p>
      </div>

      {/* Campus Support Resources Section (Preserved from Phase 1) */}
      <Card padding="none">
        <div className="px-6 py-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Campus Support Resources
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Confidential, no-cost university services available whenever you want extra guidance
            </p>
          </div>
          <span className="text-xs text-teal-700 font-medium whitespace-nowrap">
            24/7 Student Care Line: (555) 234-9900
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
          {SUPPORT_RESOURCES.map((resource, index) => (
            <div
              key={resource.id}
              className={`p-6 flex flex-col justify-between gap-4 ${
                index >= 2 ? 'md:border-t md:border-slate-200/80' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-1.5">
                  <span className="font-medium text-teal-700">{resource.category}</span>
                  <span>{resource.responseTime}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {resource.title}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {resource.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs text-slate-500 space-y-0.5">
                  <p>{resource.availability}</p>
                  <p className="text-slate-700 font-medium">{resource.locationOrContact}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenResource(resource)}
                >
                  <span>Connect</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Check-in Response Inspector Modal */}
      <Modal
        open={Boolean(inspectedEntry)}
        onClose={() => setInspectedEntry(null)}
        title="Wellbeing Check-in Response"
        subtitle={
          inspectedEntry
            ? `${inspectedEntry.date} at ${inspectedEntry.time} · ${
                inspectedEntry.isSample ? 'Sample Demo Record' : 'Submitted by You'
              }`
            : undefined
        }
      >
        {inspectedEntry && (
          <div className="space-y-5">
            <dl className="divide-y divide-slate-200/80 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Mood</dt>
                <dd className="font-semibold text-slate-900">{inspectedEntry.moodLabel}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Stress Level</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {inspectedEntry.stress} / 10
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Sleep Quality</dt>
                <dd className="font-semibold text-slate-900">{inspectedEntry.sleepQuality}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Counselor Consent & Support</dt>
                <dd className="font-medium text-slate-900">
                  {isEntrySharedWithCounselor(inspectedEntry)
                    ? `Shared with counselor (${inspectedEntry.preferredChannel ?? 'Consented History'})`
                    : 'Private only (not sent to counselors)'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Record Origin</dt>
                <dd
                  className={
                    inspectedEntry.isSample
                      ? 'text-slate-500'
                      : 'text-teal-700 font-semibold'
                  }
                >
                  {inspectedEntry.isSample ? 'Sample demonstration record' : 'Submitted by you'}
                </dd>
              </div>
            </dl>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-medium text-slate-500 mb-1">Additional Information</p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {inspectedEntry.note
                  ? `“${inspectedEntry.note}”`
                  : 'No additional notes were provided for this check-in.'}
              </p>
            </div>

            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setInspectedEntry(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Direct Support Request Modal */}
      <Modal
        open={directSupportOpen}
        onClose={() => setDirectSupportOpen(false)}
        title="Request Counselor Support"
        subtitle="Voluntary, confidential, consent-based outreach from the Office of Student Care"
      >
        {requestSubmitted ? (
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200/80 space-y-2.5">
            <p className="text-sm font-semibold text-teal-900 flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Your support request has been submitted</span>
            </p>
            <p className="text-xs text-teal-800 leading-relaxed">
              A campus counselor will follow up via your preferred contact channel. Your request
              is now visible in the Counselor Dashboard queue.
            </p>
            <div className="pt-2">
              <Button variant="teal" size="sm" onClick={() => setDirectSupportOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitDirectSupport} className="space-y-4">
            <div>
              <label htmlFor="support-topic" className="block text-xs font-medium text-slate-700 mb-1.5">
                What would you like support with?
              </label>
              <select
                id="support-topic"
                value={requestTopic}
                onChange={(e) => setRequestTopic(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="General Wellbeing Conversation">General Wellbeing Conversation</option>
                <option value="Academic Stress & Exam Pacing">Academic Stress & Exam Pacing</option>
                <option value="Sleep & Fatigue Support">Sleep & Fatigue Support</option>
                <option value="Campus Connection & Belonging">Campus Connection & Belonging</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Preferred Contact Channel
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Video Call', 'In-Person', 'Secure Message'] as const).map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => setRequestChannel(channel)}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      requestChannel === channel
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="direct-support-note" className="block text-xs font-medium text-slate-700 mb-1.5">
                Optional message for your counselor
              </label>
              <textarea
                id="direct-support-note"
                rows={3}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="Share anything that would help a counselor prepare to support you..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none resize-none"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={shareHistoryWithRequest}
                onChange={(e) => setShareHistoryWithRequest(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="font-semibold text-slate-900 block">
                  Share my relevant wellbeing check-in history with my counselor
                </strong>
                Allows an authorized counselor to review your prior check-in trend and warning
                indicator so they can offer more helpful support.
              </span>
            </label>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Submitting this request records your consent for the Office of Student Care to
              contact you. For urgent after-hours care, call or text (555) 234-9900.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setDirectSupportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Submit Support Request
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Resource Connection Modal */}
      <Modal
        open={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
        title={selectedResource?.title ?? 'Support Resource'}
        subtitle={selectedResource?.category}
      >
        {selectedResource && (
          <div className="space-y-5">
            <div className="space-y-2 text-sm text-slate-700">
              <p className="leading-relaxed">{selectedResource.description}</p>
              <div className="pt-3 space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                  <span>{selectedResource.availability}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                  <span>{selectedResource.locationOrContact}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span>Typical response: {selectedResource.responseTime}</span>
                </p>
              </div>
            </div>

            {requestSubmitted ? (
              <div className="p-4 rounded-lg bg-teal-50 border border-teal-200/80 space-y-2">
                <p className="text-sm font-semibold text-teal-900 flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <span>Support request logged with your consent</span>
                </p>
                <p className="text-xs text-teal-800 leading-relaxed">
                  Your request has been routed to the Counselor Dashboard under Student Support
                  Requests.
                </p>
                <div className="pt-2">
                  <Button variant="teal" size="sm" onClick={() => setSelectedResource(null)}>
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitResourceConnect}
                className="space-y-4 pt-4 border-t border-slate-200/80"
              >
                <p className="text-xs font-semibold text-slate-900">
                  Request a voluntary outreach follow-up
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Preferred Contact Channel
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                    {(['Video Call', 'In-Person', 'Secure Message'] as const).map((channel) => (
                      <button
                        key={channel}
                        type="button"
                        onClick={() => setRequestChannel(channel)}
                        className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          requestChannel === channel
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {channel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="resource-note"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Optional brief note for the counselor
                  </label>
                  <textarea
                    id="resource-note"
                    rows={3}
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Share what would be most helpful right now (optional)..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none resize-none"
                  />
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareHistoryWithRequest}
                    onChange={(e) => setShareHistoryWithRequest(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    <strong className="font-semibold text-slate-900 block">
                      Share my relevant check-in history for context
                    </strong>
                    Makes your prior wellbeing check-in trend visible to your assigned counselor.
                  </span>
                </label>

                <div className="flex items-center justify-end gap-2.5">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedResource(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    Send Support Request
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
