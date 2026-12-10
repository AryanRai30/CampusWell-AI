import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  History,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  DEMO_COUNSELOR,
  TOP_STRESSORS,
  WEEKLY_CAMPUS_STATS,
} from '../data/demoData';
import {
  AppointmentStatus,
  ContactChannelOption,
  CounselorAppointment,
  CounselorCaseWorkflow,
  FollowUpStage,
  StudentEarlyWarningRecord,
  SupportRequest,
  SupportRequestStatus,
  UserRole,
  WarningLevel,
} from '../types/wellbeing';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { SemanticTone, StatusText } from '../components/ui/StatusText';
import { WarningBadge } from '../components/ui/WarningBadge';

export interface FollowUpEntryPayload {
  stage: FollowUpStage;
  actionTaken: string;
  privateNote: string;
  scheduleAppointment?: {
    date: string;
    time: string;
    channel: ContactChannelOption;
    purpose: string;
  };
}

export interface ScheduleAppointmentPayload {
  studentCode: string;
  studentName: string;
  department: string;
  date: string;
  time: string;
  channel: ContactChannelOption;
  purpose: string;
  isDemoRecord: boolean;
}

interface CounselorDashboardProps {
  userRole: UserRole;
  totalCheckInsCount: number;
  sharedRecords: StudentEarlyWarningRecord[];
  privateOnlyCount: number;
  supportRequests: SupportRequest[];
  followUpByStudentCode: Record<string, CounselorCaseWorkflow>;
  appointments: CounselorAppointment[];
  onRecordFollowUp: (studentCode: string, payload: FollowUpEntryPayload) => void;
  onScheduleAppointment: (payload: ScheduleAppointmentPayload) => void;
  onUpdateAppointment: (
    appointmentId: string,
    updates: Partial<Pick<CounselorAppointment, 'status' | 'date' | 'time' | 'channel' | 'purpose'>>
  ) => void;
  onUpdateRequestStatus: (
    requestId: string,
    status: SupportRequestStatus,
    assignedTo: string | null
  ) => void;
  onGoToAnalytics: () => void;
  onGoToStudentDashboard: () => void;
  onAuthorizeCounselorDemo: () => void;
  isLoading: boolean;
  isEmptyPreview: boolean;
}

const REQUEST_STATUS_MAP: Record<SupportRequestStatus, { tone: SemanticTone; label: string }> = {
  pending: { tone: 'elevated', label: 'Awaiting Triage' },
  assigned: { tone: 'moderate', label: 'Assigned' },
  contacted: { tone: 'steady', label: 'Contacted' },
};

const APPOINTMENT_STATUS_MAP: Record<AppointmentStatus, { tone: SemanticTone; label: string }> = {
  Scheduled: { tone: 'neutral', label: 'Scheduled' },
  Rescheduled: { tone: 'moderate', label: 'Rescheduled' },
  Completed: { tone: 'steady', label: 'Completed' },
  Cancelled: { tone: 'elevated', label: 'Cancelled' },
};

const FOLLOW_UP_STAGES: FollowUpStage[] = [
  'Needs Outreach',
  'Scheduled',
  'In Follow-up',
  'Resolved',
];

const QUICK_ACTIONS = [
  'Sent gentle outreach email',
  'Completed 20-minute check-in call',
  'Connected student with Academic Coaching',
  'Confirmed recovery & closed active follow-up',
];

function getFollowUpStageBadgeClass(stage: FollowUpStage): string {
  switch (stage) {
    case 'Resolved':
      return 'text-teal-700 bg-teal-50 border-teal-200/80';
    case 'In Follow-up':
      return 'text-[#0369A1] bg-sky-50 border-sky-200/80';
    case 'Scheduled':
      return 'text-slate-700 bg-slate-100 border-slate-200/90';
    default:
      return 'text-slate-800 bg-white border-slate-300';
  }
}

function getDefaultAppointmentDate(): string {
  const tomorrow = new Date(Date.now() + 86400000);
  return tomorrow.toISOString().slice(0, 10);
}

export const CounselorDashboard: React.FC<CounselorDashboardProps> = ({
  userRole,
  totalCheckInsCount,
  sharedRecords,
  privateOnlyCount,
  supportRequests,
  followUpByStudentCode,
  appointments,
  onRecordFollowUp,
  onScheduleAppointment,
  onUpdateAppointment,
  onUpdateRequestStatus,
  onGoToAnalytics,
  onGoToStudentDashboard,
  onAuthorizeCounselorDemo,
  isLoading,
  isEmptyPreview,
}) => {
  const [warningFilter, setWarningFilter] = useState<'ALL' | WarningLevel>('ALL');
  const [stageFilter, setStageFilter] = useState<'ALL' | FollowUpStage>('ALL');
  const [originFilter, setOriginFilter] = useState<'all' | 'real' | 'demo'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Review Case Modal state
  const [selectedStudentCode, setSelectedStudentCode] = useState<string | null>(null);
  const [caseTab, setCaseTab] = useState<'overview' | 'followup'>('overview');
  const [draftStage, setDraftStage] = useState<FollowUpStage>('Needs Outreach');
  const [draftAction, setDraftAction] = useState('');
  const [draftPrivateNote, setDraftPrivateNote] = useState('');
  const [includeAppointmentInLog, setIncludeAppointmentInLog] = useState(false);
  const [caseApptDate, setCaseApptDate] = useState(getDefaultAppointmentDate());
  const [caseApptTime, setCaseApptTime] = useState('10:30');
  const [caseApptChannel, setCaseApptChannel] = useState<ContactChannelOption>('Video Call');
  const [caseApptPurpose, setCaseApptPurpose] = useState('');
  const [caseFeedback, setCaseFeedback] = useState<string | null>(null);
  const [caseError, setCaseError] = useState<string | null>(null);

  // Appointment Management state
  const [appointmentFilter, setAppointmentFilter] = useState<'upcoming' | 'all' | 'completed' | 'cancelled'>('upcoming');
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [schedStudentCode, setSchedStudentCode] = useState('');
  const [schedDate, setSchedDate] = useState(getDefaultAppointmentDate());
  const [schedTime, setSchedTime] = useState('11:00');
  const [schedChannel, setSchedChannel] = useState<ContactChannelOption>('Video Call');
  const [schedPurpose, setSchedPurpose] = useState('');
  const [schedError, setSchedError] = useState<string | null>(null);
  const [appointmentNotice, setAppointmentNotice] = useState<string | null>(null);

  // Reschedule Modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<CounselorAppointment | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');
  const [reschedChannel, setReschedChannel] = useState<ContactChannelOption>('Video Call');

  // Support Request Detail Modal state
  const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(null);

  const visibleSharedRecords = isEmptyPreview ? [] : sharedRecords;
  const visibleRequests = isEmptyPreview ? [] : supportRequests;
  const visibleAppointments = isEmptyPreview ? [] : appointments;

  const getWorkflow = (studentCode: string): CounselorCaseWorkflow =>
    followUpByStudentCode[studentCode] ?? { stage: 'Needs Outreach', history: [] };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleSharedRecords.filter((rec) => {
      const stage = (followUpByStudentCode[rec.studentCode]?.stage ?? 'Needs Outreach') as FollowUpStage;
      if (warningFilter !== 'ALL' && rec.warningLevel !== warningFilter) return false;
      if (stageFilter !== 'ALL' && stage !== stageFilter) return false;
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
  }, [visibleSharedRecords, followUpByStudentCode, warningFilter, stageFilter, originFilter, searchQuery]);

  const filteredAppointments = useMemo(() => {
    const sorted = [...visibleAppointments].sort((a, b) =>
      `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
    );
    if (appointmentFilter === 'upcoming') {
      return sorted.filter((apt) => apt.status === 'Scheduled' || apt.status === 'Rescheduled');
    }
    if (appointmentFilter === 'completed') {
      return sorted.filter((apt) => apt.status === 'Completed');
    }
    if (appointmentFilter === 'cancelled') {
      return sorted.filter((apt) => apt.status === 'Cancelled');
    }
    return sorted;
  }, [visibleAppointments, appointmentFilter]);

  const selectedRecord = useMemo(
    () =>
      selectedStudentCode
        ? visibleSharedRecords.find((r) => r.studentCode === selectedStudentCode) ?? null
        : null,
    [visibleSharedRecords, selectedStudentCode]
  );

  const selectedStudentRequests = useMemo(() => {
    if (!selectedRecord) return [];
    return visibleRequests.filter((req) => req.studentCode === selectedRecord.studentCode);
  }, [selectedRecord, visibleRequests]);

  const selectedStudentAppointments = useMemo(() => {
    if (!selectedRecord) return [];
    return visibleAppointments.filter((apt) => apt.studentCode === selectedRecord.studentCode);
  }, [selectedRecord, visibleAppointments]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // Strict authorization guard: unauthorized roles (e.g., students) cannot view identifiable counselor records
  if (userRole !== 'counselor') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card className="p-8 text-center space-y-5">
          <div className="h-12 w-12 rounded-xl bg-sky-50 border border-sky-200/80 flex items-center justify-center mx-auto">
            <Lock className="h-6 w-6 text-[#0369A1]" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-teal-700">Role-Based Privacy Protection</p>
            <h1 className="font-display text-2xl font-bold text-slate-950">
              Restricted to Authorized Campus Counselors
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
              Identifiable student check-in records, private counselor notes, appointments, and
              follow-up workflows are accessible only to authorized counselors—and only for
              students who have explicitly granted consent to share.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button variant="primary" onClick={onGoToStudentDashboard}>
              Return to Student Dashboard
            </Button>
            <Button variant="secondary" onClick={onAuthorizeCounselorDemo}>
              <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Switch to Counselor Role (Demo)</span>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Required Phase 4 Counselor KPIs
  const consentedStudentsCount = visibleSharedRecords.length;
  const newSupportRequestsCount = visibleRequests.filter((req) => req.status === 'pending').length;
  const pendingFollowUpsCount = visibleSharedRecords.filter(
    (rec) => getWorkflow(rec.studentCode).stage === 'Needs Outreach'
  ).length;
  const scheduledAppointmentsCount = visibleAppointments.filter(
    (apt) => apt.status === 'Scheduled' || apt.status === 'Rescheduled'
  ).length;
  const activeCasesCount = visibleSharedRecords.filter(
    (rec) => getWorkflow(rec.studentCode).stage !== 'Resolved'
  ).length;
  const resolvedCasesCount = visibleSharedRecords.filter(
    (rec) => getWorkflow(rec.studentCode).stage === 'Resolved'
  ).length;

  const openCaseReview = (rec: StudentEarlyWarningRecord, initialTab: 'overview' | 'followup' = 'overview') => {
    const wf = getWorkflow(rec.studentCode);
    setSelectedStudentCode(rec.studentCode);
    setCaseTab(initialTab);
    setDraftStage(wf.stage);
    setDraftAction('');
    setDraftPrivateNote('');
    setIncludeAppointmentInLog(false);
    setCaseApptDate(getDefaultAppointmentDate());
    setCaseApptTime('10:30');
    setCaseApptChannel('Video Call');
    setCaseApptPurpose('');
    setCaseFeedback(null);
    setCaseError(null);
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setCaseError(null);

    const trimmedAction = draftAction.trim();
    const trimmedNote = draftPrivateNote.trim();
    if (!trimmedAction && !trimmedNote && !includeAppointmentInLog) {
      // Allow stage-only updates cleanly by providing a clear default action description
      onRecordFollowUp(selectedRecord.studentCode, {
        stage: draftStage,
        actionTaken: `Updated follow-up stage to ${draftStage}`,
        privateNote: '',
      });
      setCaseFeedback('Follow-up stage saved to case history.');
      return;
    }

    if (includeAppointmentInLog && (!caseApptDate || !caseApptTime || !caseApptPurpose.trim())) {
      setCaseError('Please enter an appointment date, time, and purpose to schedule.');
      return;
    }

    onRecordFollowUp(selectedRecord.studentCode, {
      stage: includeAppointmentInLog && draftStage === 'Needs Outreach' ? 'Scheduled' : draftStage,
      actionTaken: trimmedAction || (includeAppointmentInLog ? 'Scheduled counselor appointment' : `Updated follow-up stage to ${draftStage}`),
      privateNote: trimmedNote,
      scheduleAppointment: includeAppointmentInLog
        ? {
            date: caseApptDate,
            time: caseApptTime,
            channel: caseApptChannel,
            purpose: caseApptPurpose.trim(),
          }
        : undefined,
    });

    if (includeAppointmentInLog && draftStage === 'Needs Outreach') {
      setDraftStage('Scheduled');
    }
    setDraftAction('');
    setDraftPrivateNote('');
    setIncludeAppointmentInLog(false);
    setCaseApptPurpose('');
    setCaseFeedback(
      includeAppointmentInLog
        ? 'Follow-up log saved and appointment scheduled.'
        : 'Follow-up update and private note saved.'
    );
  };

  const openScheduleModal = (preselectCode?: string) => {
    setSchedStudentCode(preselectCode || visibleSharedRecords[0]?.studentCode || '');
    setSchedDate(getDefaultAppointmentDate());
    setSchedTime('11:00');
    setSchedChannel('Video Call');
    setSchedPurpose('');
    setSchedError(null);
    setScheduleModalOpen(true);
  };

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    setSchedError(null);
    const student = visibleSharedRecords.find((r) => r.studentCode === schedStudentCode);
    if (!student) {
      setSchedError('Please select a consented student.');
      return;
    }
    if (!schedDate || !schedTime) {
      setSchedError('Please select both a date and time.');
      return;
    }
    if (!schedPurpose.trim()) {
      setSchedError('Please describe the appointment purpose.');
      return;
    }
    onScheduleAppointment({
      studentCode: student.studentCode,
      studentName: student.studentName,
      department: student.department,
      date: schedDate,
      time: schedTime,
      channel: schedChannel,
      purpose: schedPurpose.trim(),
      isDemoRecord: student.isDemoRecord,
    });
    setScheduleModalOpen(false);
    setAppointmentNotice(`Appointment scheduled for ${student.studentName} on ${schedDate} at ${schedTime}.`);
    window.setTimeout(() => setAppointmentNotice(null), 4000);
  };

  const openRescheduleModal = (apt: CounselorAppointment) => {
    setRescheduleTarget(apt);
    setReschedDate(apt.date);
    setReschedTime(apt.time);
    setReschedChannel(apt.channel);
  };

  const handleConfirmReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !reschedDate || !reschedTime) return;
    onUpdateAppointment(rescheduleTarget.id, {
      date: reschedDate,
      time: reschedTime,
      channel: reschedChannel,
      status: 'Rescheduled',
    });
    setAppointmentNotice(
      `Appointment for ${rescheduleTarget.studentName} rescheduled to ${reschedDate} at ${reschedTime}.`
    );
    window.setTimeout(() => setAppointmentNotice(null), 4000);
    setRescheduleTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            {DEMO_COUNSELOR.department} · {DEMO_COUNSELOR.office} · Authorized Counselor View
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Counselor Care & Case Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage consent-shared student cases, private follow-up logs, outreach stages, and
            scheduled student appointments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="secondary" onClick={onGoToAnalytics}>
            View Full Analytics
          </Button>
          <Button
            variant="primary"
            onClick={() => openScheduleModal()}
            disabled={visibleSharedRecords.length === 0}
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            <span>Schedule Appointment</span>
          </Button>
        </div>
      </div>

      {/* Consent Privacy Assurance Banner */}
      <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-3.5 flex items-start gap-3">
        <Lock className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-slate-600 leading-relaxed">
          <strong className="font-semibold text-slate-900">Consent & privacy safeguards active:</strong>{' '}
          Only students who explicitly consented to counselor support appear below.{' '}
          <span className="font-medium text-slate-800">
            {isEmptyPreview ? 0 : privateOnlyCount} private-only student record
            {privateOnlyCount === 1 ? '' : 's'}
          </span>{' '}
          remain excluded from identifiable views. Private counselor notes are restricted strictly
          to authorized counselors.
        </p>
      </div>

      {/* 6-Metric Counselor Overview Strip (All Required Phase 4 Metrics) */}
      <Card padding="none">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Consented Students</p>
            <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums mt-1.5">
              {consentedStudentsCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Shared with consent</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">New Support Requests</p>
            <p className="font-mono text-2xl font-semibold text-[#0369A1] tabular-nums mt-1.5">
              {newSupportRequestsCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {visibleRequests.length} total requests
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Pending Follow-ups</p>
            <p className="font-mono text-2xl font-semibold text-amber-700 tabular-nums mt-1.5">
              {pendingFollowUpsCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Needs outreach</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Scheduled Appointments</p>
            <p className="font-mono text-2xl font-semibold text-[#0369A1] tabular-nums mt-1.5">
              {scheduledAppointmentsCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Upcoming sessions</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Active Cases</p>
            <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums mt-1.5">
              {activeCasesCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Open follow-up</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Resolved Cases</p>
            <p className="font-mono text-2xl font-semibold text-teal-700 tabular-nums mt-1.5">
              {resolvedCasesCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Outreach completed</p>
          </div>
        </div>
      </Card>

      {/* Main Content Split: Consented Student Case Management + Appointment Management */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent Early Warning Alerts & Consented Case Queue */}
        <Card padding="none" className="xl:col-span-7 flex flex-col">
          <div className="px-6 py-5 border-b border-slate-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Recent Early Warning Alerts & Student Cases
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consent-shared student records classified by the unified Early Warning Engine
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {filteredRecords.length} shared shown
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search consented student, ID, or department..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
                  role="group"
                  aria-label="Filter cases by warning level"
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
                      onClick={() => setWarningFilter(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        warningFilter === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
                  role="group"
                  aria-label="Filter cases by follow-up stage"
                >
                  {(
                    [
                      { id: 'ALL', label: 'All Stages' },
                      { id: 'Needs Outreach', label: 'Needs Outreach' },
                      { id: 'Scheduled', label: 'Scheduled' },
                      { id: 'In Follow-up', label: 'In Follow-up' },
                      { id: 'Resolved', label: 'Resolved' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStageFilter(tab.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        stageFilter === tab.id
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
                  aria-label="Filter cases by origin"
                >
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'real', label: 'Real' },
                      { id: 'demo', label: 'Demo' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOriginFilter(tab.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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
            <div className="p-8 text-center">
              <ShieldAlert className="h-8 w-8 text-slate-300 mx-auto mb-2.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800">
                No consent-shared cases match your current filter
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4 max-w-md mx-auto leading-relaxed">
                {isEmptyPreview
                  ? 'Empty preview mode is enabled in Settings.'
                  : originFilter === 'real'
                  ? 'No real student has consented to counselor support yet. Check-ins kept private remain excluded.'
                  : 'Try clearing your search or switching warning and stage filters.'}
              </p>
              {!isEmptyPreview && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setWarningFilter('ALL');
                    setStageFilter('ALL');
                    setOriginFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Reset Filters
                </Button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200/80">
              {filteredRecords.map((rec) => {
                const workflow = getWorkflow(rec.studentCode);
                const matchingRequest = visibleRequests.find(
                  (r) => r.studentCode === rec.studentCode
                );
                return (
                  <li
                    key={rec.studentCode}
                    className="px-6 py-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900 text-sm">
                          {rec.studentName}
                        </span>
                        <span className="font-mono text-slate-400">{rec.studentCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {rec.department} ({rec.year})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            rec.isDemoRecord
                              ? 'text-slate-400'
                              : 'text-teal-700 font-semibold'
                          }
                        >
                          {rec.isDemoRecord ? 'Demo Data' : 'Real Student Submission'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <WarningBadge level={rec.warningLevel} size="sm" />
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${getFollowUpStageBadgeClass(
                            workflow.stage
                          )}`}
                        >
                          Follow-up: {workflow.stage}
                        </span>
                        {matchingRequest && (
                          <span className="text-[11px] font-medium text-[#0369A1]">
                            · Support Request ({REQUEST_STATUS_MAP[matchingRequest.status].label})
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-medium text-slate-800 leading-relaxed">
                        {rec.triggeredReasons[0]}
                      </p>

                      <p className="text-xs text-slate-500 leading-relaxed">
                        Mood: <strong className="font-medium text-slate-700">{rec.latestCheckIn.moodLabel}</strong>{' '}
                        · Stress{' '}
                        <strong className="font-mono tabular-nums text-slate-700">
                          {rec.latestCheckIn.stress}/10
                        </strong>{' '}
                        · Sleep:{' '}
                        <strong className="font-medium text-slate-700">
                          {rec.latestCheckIn.sleepQuality}
                        </strong>{' '}
                        · Last follow-up:{' '}
                        <span className="font-mono tabular-nums text-slate-700">
                          {workflow.lastFollowUpDate ?? 'None yet'}
                        </span>
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openCaseReview(rec, 'overview')}
                      >
                        Review Case
                      </Button>
                      <button
                        type="button"
                        onClick={() => openCaseReview(rec, 'followup')}
                        className="text-xs font-medium text-[#0369A1] hover:text-[#075985] cursor-pointer whitespace-nowrap"
                      >
                        Log Follow-up
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Appointment Management Panel */}
        <Card padding="none" className="xl:col-span-5 flex flex-col">
          <div className="px-6 py-5 border-b border-slate-200/80 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Counselor Appointments
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Schedule, reschedule, complete, or cancel student sessions
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => openScheduleModal()}
                disabled={visibleSharedRecords.length === 0}
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New</span>
              </Button>
            </div>

            {appointmentNotice && (
              <div className="px-3.5 py-2.5 rounded-lg bg-teal-50 border border-teal-200/80 text-xs text-teal-900 flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                <span>{appointmentNotice}</span>
              </div>
            )}

            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Filter appointments by status"
            >
              {(
                [
                  { id: 'upcoming', label: 'Upcoming' },
                  { id: 'all', label: 'All' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'cancelled', label: 'Cancelled' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAppointmentFilter(tab.id)}
                  className={`flex-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    appointmentFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="h-8 w-8 text-slate-300 mx-auto mb-2.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800">
                No {appointmentFilter === 'all' ? '' : appointmentFilter} appointments
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Schedule a session with any consented student from the button above.
              </p>
              {visibleSharedRecords.length > 0 && (
                <Button variant="secondary" size="sm" onClick={() => openScheduleModal()}>
                  Schedule Appointment
                </Button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200/80">
              {filteredAppointments.map((apt) => {
                const statusMeta = APPOINTMENT_STATUS_MAP[apt.status];
                const isActive = apt.status === 'Scheduled' || apt.status === 'Rescheduled';
                return (
                  <li key={apt.id} className="px-6 py-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {apt.studentName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-400">
                            {apt.studentCode}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {apt.department} · {apt.channel} ·{' '}
                          <span
                            className={
                              apt.isDemoRecord ? 'text-slate-400' : 'text-teal-700 font-semibold'
                            }
                          >
                            {apt.isDemoRecord ? 'Demo Data' : 'Real Student'}
                          </span>
                        </p>
                      </div>
                      <StatusText tone={statusMeta.tone} label={statusMeta.label} />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-medium text-slate-900">
                        <Clock className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                        {apt.date} at {apt.time}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-600">{apt.counselorName}</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{apt.purpose}</p>

                    {isActive && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          variant="teal"
                          size="sm"
                          onClick={() => {
                            onUpdateAppointment(apt.id, { status: 'Completed' });
                            setAppointmentNotice(`Marked ${apt.studentName}'s appointment as completed.`);
                            window.setTimeout(() => setAppointmentNotice(null), 3500);
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Complete</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openRescheduleModal(apt)}
                        >
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reschedule</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onUpdateAppointment(apt.id, { status: 'Cancelled' });
                            setAppointmentNotice(`Cancelled appointment for ${apt.studentName}.`);
                            window.setTimeout(() => setAppointmentNotice(null), 3500);
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          <span>Cancel</span>
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Student Support Request Overview Table */}
      <Card padding="none">
        <div className="px-6 py-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Student Support Request Overview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct outreach requests initiated voluntarily by students with explicit consent
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {visibleRequests.length} total requests
          </span>
        </div>

        {visibleRequests.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ClipboardList}
              title="No active student support requests"
              description="Voluntary outreach requests submitted from student check-ins, the AI Support Assistant, or support resources will appear here for counselor assignment."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-4">Student & Origin</th>
                  <th className="py-3 px-4">Support Topic</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4 text-right">Wait Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-sm">
                {visibleRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-6 pr-4 align-middle">
                      <p className="font-medium text-slate-900 whitespace-nowrap">
                        {req.studentName}
                      </p>
                      <p className="text-xs text-slate-500 whitespace-nowrap">
                        <span className="font-mono">{req.studentCode}</span> · {req.department}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          req.isSample ? 'text-slate-400' : 'text-teal-700 font-semibold'
                        }`}
                      >
                        {req.isSample ? 'Demo Data' : 'Real Student Submission'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 align-middle">
                      <p className="text-slate-800 font-medium">{req.topic}</p>
                      <p className="text-xs text-slate-500 truncate max-w-[260px]">
                        {req.studentNote}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 align-middle text-xs text-slate-600 whitespace-nowrap">
                      {req.preferredChannel}
                    </td>
                    <td className="py-3.5 px-4 align-middle text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {req.waitTime}
                    </td>
                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <StatusText
                        tone={REQUEST_STATUS_MAP[req.status].tone}
                        label={REQUEST_STATUS_MAP[req.status].label}
                      />
                      {req.assignedTo && (
                        <p className="text-xs text-slate-500 mt-0.5">{req.assignedTo}</p>
                      )}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 align-middle text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {req.status === 'pending' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              onUpdateRequestStatus(req.id, 'assigned', DEMO_COUNSELOR.name)
                            }
                          >
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Assign to Me</span>
                          </Button>
                        )}
                        {req.status === 'assigned' && (
                          <Button
                            variant="teal"
                            size="sm"
                            onClick={() =>
                              onUpdateRequestStatus(
                                req.id,
                                'contacted',
                                req.assignedTo || DEMO_COUNSELOR.name
                              )
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark Contacted</span>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedRequest(req)}
                        >
                          Summary
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Preserved Campus Wellbeing Statistics & Top Stressors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Campus Wellbeing Statistics
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Anonymized weekly distribution across{' '}
                <span className="font-mono tabular-nums font-medium text-slate-700">
                  {isEmptyPreview ? '0' : totalCheckInsCount.toLocaleString()}
                </span>{' '}
                voluntary campus check-ins
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0D9488]" aria-hidden="true" />
                <span>Steady</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#38BDF8]" aria-hidden="true" />
                <span>Moderate</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" aria-hidden="true" />
                <span>Needs Support</span>
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={isEmptyPreview ? [] : WEEKLY_CAMPUS_STATS}
                margin={{ top: 4, right: 6, left: -20, bottom: 0 }}
              >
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
                <Bar dataKey="steady" name="Steady" stackId="a" fill="#0D9488" />
                <Bar dataKey="moderate" name="Moderate Strain" stackId="a" fill="#38BDF8" />
                <Bar
                  dataKey="elevated"
                  name="Needs Support"
                  stackId="a"
                  fill="#D97706"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-slate-950 mb-1">
            Top Reported Stressors
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Aggregated anonymous themes from student check-ins this week
          </p>
          <div className="space-y-4">
            {TOP_STRESSORS.map((item) => (
              <div key={item.factor} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800">{item.factor}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.percentage}% ·{' '}
                    <span className="font-sans text-slate-500">{item.change}</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0369A1]"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Comprehensive Review Case & Follow-up Management Modal */}
      <Modal
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedStudentCode(null)}
        maxWidthClass="max-w-2xl"
        title={
          selectedRecord
            ? `${selectedRecord.studentName} (${selectedRecord.studentCode})`
            : 'Review Case'
        }
        subtitle={
          selectedRecord
            ? `${selectedRecord.department} · ${selectedRecord.year} · ${
                selectedRecord.isDemoRecord ? 'Demo Data' : 'Real Student Submission'
              }`
            : undefined
        }
      >
        {selectedRecord &&
          (() => {
            const workflow = getWorkflow(selectedRecord.studentCode);
            const historyList = workflow.history ?? [];
            return (
              <div className="space-y-5">
                {/* Independent Warning Level vs Follow-up Stage */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500">
                      Early Warning Level (Engine Classification)
                    </p>
                    <div>
                      <WarningBadge level={selectedRecord.warningLevel} size="md" />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Automatically derived from consented check-in rules.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500">
                      Counselor Follow-up Stage (Workflow)
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{workflow.stage}</p>
                    <p className="text-[11px] text-slate-500">
                      Last follow-up:{' '}
                      <span className="font-mono tabular-nums text-slate-700">
                        {workflow.lastFollowUpDate ?? 'None yet'}
                      </span>
                      {workflow.assignedCounselor ? ` · ${workflow.assignedCounselor}` : ''}
                    </p>
                  </div>
                </div>

                {/* Modal Section Switcher */}
                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                  role="tablist"
                  aria-label="Case review sections"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={caseTab === 'overview'}
                    onClick={() => setCaseTab('overview')}
                    className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      caseTab === 'overview'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Case Overview & History</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={caseTab === 'followup'}
                    onClick={() => setCaseTab('followup')}
                    className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      caseTab === 'followup'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Follow-up & Private Notes ({historyList.length})</span>
                  </button>
                </div>

                {caseTab === 'overview' ? (
                  <div className="space-y-4">
                    {/* Consent Notice */}
                    <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/80 flex items-start gap-2.5 text-xs text-teal-900">
                      <ShieldCheck
                        className="h-4 w-4 text-teal-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold">
                          Consent Status:{' '}
                          {selectedRecord.consentScope === 'full-history'
                            ? 'Full Relevant Check-in History Shared'
                            : 'Consented Check-in(s) Only'}
                        </p>
                        <p className="text-teal-800 mt-0.5">
                          Showing {selectedRecord.checkInHistory.length} consented check-in record
                          {selectedRecord.checkInHistory.length === 1 ? '' : 's'}.
                        </p>
                      </div>
                    </div>

                    {/* Latest Check-in & Warning Explanation */}
                    <div className="p-4 rounded-xl bg-white border border-slate-200/80 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          Latest Check-in ({selectedRecord.latestCheckIn.date} ·{' '}
                          {selectedRecord.latestCheckIn.time})
                        </span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          Mood: {selectedRecord.latestCheckIn.moodLabel} · Stress{' '}
                          {selectedRecord.latestCheckIn.stress}/10 · Sleep:{' '}
                          {selectedRecord.latestCheckIn.sleepQuality}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {selectedRecord.ruleBasedCounselorExplanation.explanation}
                      </p>

                      <div className="space-y-1">
                        <p className="text-xs font-medium text-slate-600">Warning Signals</p>
                        <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                          {selectedRecord.triggeredReasons.map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      </div>

                      <p className="text-xs text-slate-600 pt-2 border-t border-slate-100 leading-relaxed">
                        <strong className="font-medium text-slate-800">Trend:</strong>{' '}
                        {selectedRecord.trend.whatChanged} {selectedRecord.trend.whyItMatters}
                      </p>

                      {selectedRecord.latestCheckIn.note && (
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 text-xs text-slate-700">
                          <span className="font-medium text-slate-500 block mb-0.5">
                            Consented Student Note
                          </span>
                          “{selectedRecord.latestCheckIn.note}”
                        </div>
                      )}
                    </div>

                    {/* Linked Student Support Request(s) */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Student Support Request ({selectedStudentRequests.length})
                      </p>
                      {selectedStudentRequests.length === 0 ? (
                        <p className="text-xs text-slate-500 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                          No separate support ticket logged for this student yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedStudentRequests.map((req) => (
                            <div
                              key={req.id}
                              className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-200/80 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900">{req.topic}</span>
                                <StatusText
                                  tone={REQUEST_STATUS_MAP[req.status].tone}
                                  label={REQUEST_STATUS_MAP[req.status].label}
                                />
                              </div>
                              <p className="text-slate-700 leading-relaxed">“{req.studentNote}”</p>
                              <p className="text-slate-500">
                                Preferred channel: {req.preferredChannel} · Submitted{' '}
                                {req.submittedAt}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Previous Relevant Check-in History */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Previous Relevant Check-in History ({selectedRecord.checkInHistory.length})
                      </p>
                      <div className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 bg-white text-xs max-h-48 overflow-y-auto">
                        {selectedRecord.checkInHistory
                          .slice()
                          .reverse()
                          .map((entry) => (
                            <div
                              key={entry.id}
                              className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                            >
                              <span className="font-mono text-slate-600 tabular-nums">
                                {entry.date} · {entry.time}
                              </span>
                              <span className="text-slate-800">
                                {entry.moodLabel} · Stress{' '}
                                <strong className="font-mono tabular-nums">{entry.stress}/10</strong>{' '}
                                · Sleep: {entry.sleepQuality}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Linked Appointments */}
                    {selectedStudentAppointments.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-900">
                          Appointments ({selectedStudentAppointments.length})
                        </p>
                        <div className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 bg-white text-xs">
                          {selectedStudentAppointments.map((apt) => (
                            <div
                              key={apt.id}
                              className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <p className="font-mono font-medium text-slate-900 tabular-nums">
                                  {apt.date} at {apt.time} ({apt.channel})
                                </p>
                                <p className="text-slate-600">{apt.purpose}</p>
                              </div>
                              <StatusText
                                tone={APPOINTMENT_STATUS_MAP[apt.status].tone}
                                label={APPOINTMENT_STATUS_MAP[apt.status].label}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5">
                    {caseFeedback && (
                      <div className="px-3.5 py-2.5 rounded-lg bg-teal-50 border border-teal-200/80 text-xs text-teal-900 flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                        <span>{caseFeedback}</span>
                      </div>
                    )}
                    {caseError && (
                      <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                        {caseError}
                      </div>
                    )}

                    {/* Follow-up Recording Form */}
                    <form
                      onSubmit={handleSaveFollowUp}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-4"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">
                          Follow-up Stage (Independent of Warning Level)
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {FOLLOW_UP_STAGES.map((stage) => (
                            <button
                              key={stage}
                              type="button"
                              onClick={() => setDraftStage(stage)}
                              className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                draftStage === stage
                                  ? 'bg-[#0369A1] text-white border-[#0369A1]'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {stage}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="followup-action"
                          className="block text-xs font-semibold text-slate-900 mb-1.5"
                        >
                          Action Taken
                        </label>
                        <input
                          id="followup-action"
                          type="text"
                          value={draftAction}
                          onChange={(e) => setDraftAction(e.target.value)}
                          placeholder="e.g., Sent outreach email, held 20-min check-in call..."
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {QUICK_ACTIONS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setDraftAction(preset)}
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] text-slate-600 hover:border-[#0284C7] hover:text-[#0369A1] cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="followup-private-note"
                          className="block text-xs font-semibold text-slate-900 mb-1"
                        >
                          Private Counselor Note
                        </label>
                        <p className="text-[11px] text-slate-500 mb-1.5 flex items-center gap-1">
                          <Lock className="h-3 w-3 text-teal-700" aria-hidden="true" />
                          <span>Accessible only to authorized counselors — never visible to students</span>
                        </p>
                        <textarea
                          id="followup-private-note"
                          rows={3}
                          value={draftPrivateNote}
                          onChange={(e) => setDraftPrivateNote(e.target.value)}
                          placeholder="Record confidential session observations, next outreach plan, or resource referrals..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none resize-none"
                        />
                      </div>

                      {/* Optional inline appointment booking */}
                      <div className="pt-2 border-t border-slate-200/80 space-y-3">
                        <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-slate-800">
                          <input
                            type="checkbox"
                            checked={includeAppointmentInLog}
                            onChange={(e) => setIncludeAppointmentInLog(e.target.checked)}
                            className="h-4 w-4 accent-[#0369A1] cursor-pointer"
                          />
                          <span>Also record & schedule an appointment with this follow-up</span>
                        </label>

                        {includeAppointmentInLog && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                            <div>
                              <label className="block text-[11px] text-slate-600 mb-1">Date</label>
                              <input
                                type="date"
                                value={caseApptDate}
                                onChange={(e) => setCaseApptDate(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-600 mb-1">Time</label>
                              <input
                                type="time"
                                value={caseApptTime}
                                onChange={(e) => setCaseApptTime(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-600 mb-1">Channel</label>
                              <select
                                value={caseApptChannel}
                                onChange={(e) =>
                                  setCaseApptChannel(e.target.value as ContactChannelOption)
                                }
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                              >
                                <option value="Video Call">Video Call</option>
                                <option value="In-Person">In-Person</option>
                                <option value="Secure Message">Secure Message</option>
                              </select>
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] text-slate-600 mb-1">
                                Appointment Purpose
                              </label>
                              <input
                                type="text"
                                value={caseApptPurpose}
                                onChange={(e) => setCaseApptPurpose(e.target.value)}
                                placeholder="e.g., 20-min finals stress pacing and sleep strategy check-in"
                                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end">
                        <Button type="submit" variant="primary" size="sm">
                          Save Follow-up Entry
                        </Button>
                      </div>
                    </form>

                    {/* Previous Follow-up History Timeline */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-slate-900">
                        Previous Follow-up History ({historyList.length})
                      </p>
                      {historyList.length === 0 ? (
                        <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                          No follow-up actions have been logged for this student yet.
                        </p>
                      ) : (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                          {historyList.map((entry) => (
                            <div
                              key={entry.id}
                              className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-slate-600 tabular-nums">
                                  {entry.date} · {entry.time} · {entry.counselorName}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${getFollowUpStageBadgeClass(
                                    entry.stage
                                  )}`}
                                >
                                  {entry.stage}
                                </span>
                              </div>
                              <p className="font-medium text-slate-900">{entry.actionTaken}</p>
                              {entry.appointmentSummary && (
                                <p className="text-[#0369A1] font-medium">
                                  Appointment: {entry.appointmentSummary}
                                </p>
                              )}
                              {entry.privateNote && (
                                <p className="text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200/60 leading-relaxed">
                                  <span className="font-medium text-slate-500">Private note: </span>
                                  {entry.privateNote}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const code = selectedRecord.studentCode;
                      setSelectedStudentCode(null);
                      openScheduleModal(code);
                    }}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Schedule Appointment</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedStudentCode(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            );
          })()}
      </Modal>

      {/* Schedule Appointment Modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Schedule Student Appointment"
        subtitle="Available only for students who have consented to counselor support"
      >
        <form onSubmit={handleCreateAppointment} className="space-y-4">
          {schedError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {schedError}
            </div>
          )}

          <div>
            <label
              htmlFor="sched-student"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Consented Student
            </label>
            <select
              id="sched-student"
              value={schedStudentCode}
              onChange={(e) => setSchedStudentCode(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
            >
              {visibleSharedRecords.map((rec) => (
                <option key={rec.studentCode} value={rec.studentCode}>
                  {rec.studentName} ({rec.studentCode}) — {rec.department}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sched-date"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Appointment Date
              </label>
              <input
                id="sched-date"
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sched-time"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Appointment Time
              </label>
              <input
                id="sched-time"
                type="time"
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Meeting Format
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(['Video Call', 'In-Person', 'Secure Message'] as const).map((channel) => (
                <button
                  key={channel}
                  type="button"
                  onClick={() => setSchedChannel(channel)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    schedChannel === channel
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
              htmlFor="sched-purpose"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Appointment Purpose
            </label>
            <textarea
              id="sched-purpose"
              rows={3}
              value={schedPurpose}
              onChange={(e) => setSchedPurpose(e.target.value)}
              placeholder="e.g., 20-minute exam stress support, sleep strategy review, or campus resource connection..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setScheduleModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Confirm Appointment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Appointment Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.studentName} (${rescheduleTarget.studentCode})`
            : undefined
        }
      >
        {rescheduleTarget && (
          <form onSubmit={handleConfirmReschedule} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">New Date</label>
                <input
                  type="date"
                  value={reschedDate}
                  onChange={(e) => setReschedDate(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">New Time</label>
                <input
                  type="time"
                  value={reschedTime}
                  onChange={(e) => setReschedTime(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Meeting Format
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Video Call', 'In-Person', 'Secure Message'] as const).map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => setReschedChannel(channel)}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      reschedChannel === channel
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setRescheduleTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save New Time
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Support Request Detail Modal */}
      <Modal
        open={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={selectedRequest?.topic ?? 'Support Request'}
        subtitle={
          selectedRequest
            ? `${selectedRequest.studentName} · ${selectedRequest.studentCode} · ${selectedRequest.department}`
            : undefined
        }
      >
        {selectedRequest && (
          <div className="space-y-4">
            <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200/80">
              “{selectedRequest.studentNote}”
            </div>
            <dl className="divide-y divide-slate-200/80 text-xs">
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Record Origin</dt>
                <dd
                  className={
                    selectedRequest.isSample ? 'text-slate-600' : 'text-teal-700 font-semibold'
                  }
                >
                  {selectedRequest.isSample ? 'Demo Data' : 'Real Student Submission'}
                </dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Preferred Channel</dt>
                <dd className="font-medium text-slate-900">{selectedRequest.preferredChannel}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="font-medium text-slate-900">{selectedRequest.submittedAt}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Assigned Counselor</dt>
                <dd className="font-medium text-slate-900">
                  {selectedRequest.assignedTo || 'Unassigned'}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end pt-2">
              <Button variant="primary" size="sm" onClick={() => setSelectedRequest(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
