import {
  DEMO_PRESENTATION_CHAT_MESSAGES,
  DEMO_STUDENT,
  INITIAL_ALERTS,
  INITIAL_CHECKINS,
  INITIAL_SETTINGS,
  INITIAL_SUPPORT_REQUESTS,
} from '../data/demoData';
import {
  AppSettingsState,
  CheckInEntry,
  CounselorAppointment,
  CounselorCaseWorkflow,
  EarlyWarningAlert,
  MoodOption,
  SleepQualityOption,
  StudentProfile,
  SupportChatMessage,
  SupportRequest,
  WellbeingStatus,
} from '../types/wellbeing';
import { toSafeString, toSafeStringArray } from '../utils/safeText';

const STORAGE_KEY = 'campuswell_ai_phase3_consent_state_v1';

export interface StudentConsentState {
  hasGrantedCounselorConsent: boolean;
  sharePriorHistory: boolean;
  grantedAt?: string;
}

export interface CampusWellState {
  activeStudent: StudentProfile;
  checkIns: CheckInEntry[];
  alerts: EarlyWarningAlert[];
  supportRequests: SupportRequest[];
  followUpByStudentCode: Record<string, CounselorCaseWorkflow>;
  appointments: CounselorAppointment[];
  chatMessages: SupportChatMessage[];
  studentConsent: StudentConsentState;
  settings: AppSettingsState;
}

export const INITIAL_FOLLOW_UP_WORKFLOWS: Record<string, CounselorCaseWorkflow> = {
  'CW-1842': {
    stage: 'Needs Outreach',
    lastFollowUpDate: '2026-12-09',
    privateNotes:
      'Student explicitly requested a 20-minute strategy session ahead of thermodynamics finals.',
    history: [
      {
        id: 'fu-1842-1',
        date: '2026-12-09',
        time: '08:30 AM',
        recordedAtIso: '2026-12-09T08:30:00.000Z',
        counselorName: 'Dr. Hannah Brooks',
        stage: 'Needs Outreach',
        actionTaken: 'Reviewed consented check-in and flagged for same-day outreach',
        privateNote:
          'Stress rose from 6/10 to 9/10 across three check-ins with poor sleep. Prioritize Video Call outreach.',
      },
    ],
  },
  'CW-3091': {
    stage: 'Needs Outreach',
    lastFollowUpDate: '2026-12-09',
    privateNotes: 'Freshman transition and belonging support requested.',
    history: [
      {
        id: 'fu-3091-1',
        date: '2026-12-09',
        time: '08:05 AM',
        recordedAtIso: '2026-12-09T08:05:00.000Z',
        counselorName: 'Dr. Hannah Brooks',
        stage: 'Needs Outreach',
        actionTaken: 'Queued for first-year transition and peer circle referral',
        privateNote:
          'Student requested In-Person conversation about campus connection and peer wellness groups.',
      },
    ],
  },
  'CW-2715': {
    stage: 'Scheduled',
    assignedCounselor: 'Dr. Hannah Brooks',
    lastFollowUpDate: '2026-12-08',
    privateNotes: 'Scheduled thesis and exam pacing consultation.',
    history: [
      {
        id: 'fu-2715-1',
        date: '2026-12-08',
        time: '04:40 PM',
        recordedAtIso: '2026-12-08T16:40:00.000Z',
        counselorName: 'Dr. Hannah Brooks',
        stage: 'Scheduled',
        actionTaken: 'Scheduled 25-minute wellbeing & exam pacing check-in',
        privateNote:
          'Student responded positively to outreach message; confirmed appointment for Dec 11.',
        appointmentSummary: '2026-12-11 at 10:30 (Video Call)',
      },
    ],
  },
  'CW-1490': {
    stage: 'In Follow-up',
    assignedCounselor: 'Marcus Vance, LCSW',
    lastFollowUpDate: '2026-12-08',
    privateNotes: 'Ongoing check-in during architecture studio critique week.',
    history: [
      {
        id: 'fu-1490-1',
        date: '2026-12-05',
        time: '02:15 PM',
        recordedAtIso: '2026-12-05T14:15:00.000Z',
        counselorName: 'Marcus Vance, LCSW',
        stage: 'Scheduled',
        actionTaken: 'Initial brief check-in arranged via secure message',
        privateNote: 'Shared studio break pacing guide and sleep hygiene tips.',
      },
      {
        id: 'fu-1490-2',
        date: '2026-12-08',
        time: '01:20 PM',
        recordedAtIso: '2026-12-08T13:20:00.000Z',
        counselorName: 'Marcus Vance, LCSW',
        stage: 'In Follow-up',
        actionTaken: 'Completed brief check-in and booked post-critique follow-up',
        privateNote:
          'Student managing studio hours better; follow-up set for Dec 12 to confirm recovery.',
        appointmentSummary: '2026-12-12 at 14:00 (In-Person)',
      },
    ],
  },
  'CW-1129': {
    stage: 'Resolved',
    assignedCounselor: 'Dr. Hannah Brooks',
    lastFollowUpDate: '2026-12-08',
    privateNotes: 'Connected with peer wellness circle; stress returned to 3/10.',
    history: [
      {
        id: 'fu-1129-1',
        date: '2026-12-02',
        time: '11:00 AM',
        recordedAtIso: '2026-12-02T11:00:00.000Z',
        counselorName: 'Dr. Hannah Brooks',
        stage: 'In Follow-up',
        actionTaken: 'Held 20-minute consultation and introduced Peer Wellness Circle',
        privateNote: 'Student felt supported after clinical rotation adjustments.',
      },
      {
        id: 'fu-1129-2',
        date: '2026-12-08',
        time: '10:15 AM',
        recordedAtIso: '2026-12-08T10:15:00.000Z',
        counselorName: 'Dr. Hannah Brooks',
        stage: 'Resolved',
        actionTaken: 'Confirmed steady sleep and mood recovery; closed active outreach',
        privateNote: 'Student knows how to re-request support anytime.',
      },
    ],
  },
  'CW-3552': {
    stage: 'Resolved',
    assignedCounselor: 'Marcus Vance, LCSW',
    lastFollowUpDate: '2026-12-07',
    privateNotes: 'Shared breathing and study pacing handout; student doing well.',
    history: [
      {
        id: 'fu-3552-1',
        date: '2026-12-07',
        time: '03:00 PM',
        recordedAtIso: '2026-12-07T15:00:00.000Z',
        counselorName: 'Marcus Vance, LCSW',
        stage: 'Resolved',
        actionTaken: 'Completed stress management check-in call',
        privateNote: 'Positive mood and excellent sleep; no further outreach needed at this time.',
      },
    ],
  },
};

export const INITIAL_APPOINTMENTS: CounselorAppointment[] = [
  {
    id: 'apt-demo-101',
    studentCode: 'CW-2715',
    studentName: 'Daniel Okafor',
    department: 'Economics',
    date: '2026-12-11',
    time: '10:30',
    channel: 'Video Call',
    purpose: 'Thesis deadline & finals stress pacing check-in',
    status: 'Scheduled',
    counselorName: 'Dr. Hannah Brooks',
    createdAt: '2026-12-08',
    isDemoRecord: true,
  },
  {
    id: 'apt-demo-102',
    studentCode: 'CW-1490',
    studentName: 'Chloe Bennett',
    department: 'Architecture',
    date: '2026-12-12',
    time: '14:00',
    channel: 'In-Person',
    purpose: 'Post-critique fatigue recovery & sleep routine check-in',
    status: 'Scheduled',
    counselorName: 'Marcus Vance, LCSW',
    createdAt: '2026-12-08',
    isDemoRecord: true,
  },
  {
    id: 'apt-demo-103',
    studentCode: 'CW-1129',
    studentName: 'Sofia Alvarez',
    department: 'Nursing',
    date: '2026-12-08',
    time: '10:00',
    channel: 'Video Call',
    purpose: 'Follow-up after clinical rotation stress recovery',
    status: 'Completed',
    counselorName: 'Dr. Hannah Brooks',
    createdAt: '2026-12-02',
    updatedAt: '2026-12-08',
    isDemoRecord: true,
  },
];

export function createWelcomeChatMessage(firstName: string = DEMO_STUDENT.firstName): SupportChatMessage {
  return {
    id: 'msg-welcome',
    sender: 'assistant',
    text: `Hi ${firstName}, welcome to CampusWell AI Support Assistant. I am here to offer a calm, private space to talk through academic stress, sleep, time management, or anything on your mind today. How are you feeling right now?`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    source: 'system',
    suggestedActivities: [
      'Share what feels heaviest right now—even a sentence or two is plenty.',
      'Try one of the quick conversation topics on the right to get started.',
    ],
  };
}

export const MOOD_TO_SCORE: Record<MoodOption, number> = {
  'Very Happy': 5,
  Good: 4,
  Neutral: 3,
  Stressed: 2,
  'Very Low': 1,
};

export const SLEEP_QUALITY_TO_HOURS: Record<SleepQualityOption, number> = {
  Excellent: 8.2,
  Good: 7.3,
  Average: 6.2,
  Poor: 4.8,
};

export const SLEEP_QUALITY_TO_POINTS: Record<SleepQualityOption, number> = {
  Excellent: 25,
  Good: 20,
  Average: 13,
  Poor: 6,
};

export function getDefaultState(): CampusWellState {
  return {
    activeStudent: { ...DEMO_STUDENT },
    checkIns: INITIAL_CHECKINS,
    alerts: INITIAL_ALERTS,
    supportRequests: INITIAL_SUPPORT_REQUESTS,
    followUpByStudentCode: { ...INITIAL_FOLLOW_UP_WORKFLOWS },
    appointments: INITIAL_APPOINTMENTS,
    chatMessages: [createWelcomeChatMessage(DEMO_STUDENT.firstName)],
    studentConsent: {
      hasGrantedCounselorConsent: false,
      sharePriorHistory: false,
    },
    settings: {
      ...INITIAL_SETTINGS,
      counselorShareConsent: false,
    },
  };
}

/**
 * Isolated in-memory sandbox for Presentation Demonstration Mode.
 * Never overwrites or deletes the user's persisted localStorage data.
 */
export function createDemoSandboxState(): CampusWellState {
  return {
    activeStudent: { ...DEMO_STUDENT, isDemoProfile: true },
    checkIns: INITIAL_CHECKINS.map((c) => ({ ...c })),
    alerts: INITIAL_ALERTS.map((a) => ({ ...a })),
    supportRequests: INITIAL_SUPPORT_REQUESTS.map((r) => ({ ...r })),
    followUpByStudentCode: Object.fromEntries(
      Object.entries(INITIAL_FOLLOW_UP_WORKFLOWS).map(([k, v]) => [
        k,
        { ...v, history: v.history ? v.history.map((h) => ({ ...h })) : [] },
      ])
    ),
    appointments: INITIAL_APPOINTMENTS.map((a) => ({ ...a })),
    chatMessages: DEMO_PRESENTATION_CHAT_MESSAGES.map((m) => ({ ...m })),
    studentConsent: {
      hasGrantedCounselorConsent: false,
      sharePriorHistory: false,
    },
    settings: {
      ...INITIAL_SETTINGS,
      counselorShareConsent: false,
    },
  };
}

/**
 * Normalize check-in entries loaded from localStorage so older records remain safe.
 */
function normalizeCheckIn(entry: Partial<CheckInEntry>): CheckInEntry {
  const moodLabel: MoodOption = entry.moodLabel ?? 'Neutral';
  const sleepQuality: SleepQualityOption = entry.sleepQuality ?? 'Average';
  const stress = typeof entry.stress === 'number' ? Math.min(10, Math.max(1, entry.stress)) : 5;
  const computed = calculatePhase2WellbeingScore({ moodLabel, stress, sleepQuality });

  return {
    id: entry.id ?? `chk-${Date.now()}`,
    date: entry.date ?? new Date().toISOString().slice(0, 10),
    label: entry.label ?? 'Recent',
    time: entry.time ?? '09:00 AM',
    submittedAtIso: entry.submittedAtIso ?? new Date().toISOString(),
    wellbeingScore:
      typeof entry.wellbeingScore === 'number' ? entry.wellbeingScore : computed.score,
    mood: typeof entry.mood === 'number' ? entry.mood : MOOD_TO_SCORE[moodLabel],
    moodLabel,
    stress,
    sleepQuality,
    sleepHours:
      typeof entry.sleepHours === 'number'
        ? entry.sleepHours
        : SLEEP_QUALITY_TO_HOURS[sleepQuality],
    energy: typeof entry.energy === 'number' ? entry.energy : 3,
    academicLoad: entry.academicLoad ?? 'Busy',
    socialConnection: entry.socialConnection ?? 'Connected',
    primaryTag: entry.primaryTag ?? 'Voluntary Check-in',
    note: entry.note ?? '',
    requestedSupport: Boolean(entry.requestedSupport),
    preferredChannel: entry.preferredChannel,
    counselorConsent: Boolean(entry.counselorConsent),
    sharePriorHistoryConsent: Boolean(entry.sharePriorHistoryConsent),
    status: entry.status ?? computed.status,
    isSample: Boolean(entry.isSample),
  };
}

function normalizeChatMessage(raw: unknown, idx: number): SupportChatMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const safeText = toSafeString(record.text, '').trim();
  if (!safeText) return null;

  const sender: SupportChatMessage['sender'] =
    record.sender === 'student' ? 'student' : 'assistant';
  const source: SupportChatMessage['source'] =
    record.source === 'gemini' || record.source === 'fallback' || record.source === 'system'
      ? record.source
      : undefined;
  const safeModel = toSafeString(record.model, '').trim();

  return {
    id: toSafeString(record.id, `msg-${idx}-${Date.now()}`),
    sender,
    text: safeText,
    timestamp: toSafeString(record.timestamp, ''),
    source,
    model: safeModel || undefined,
    suggestedActivities: toSafeStringArray(record.suggestedActivities),
    recommendedResources: toSafeStringArray(record.recommendedResources),
    encourageCounselor: Boolean(record.encourageCounselor),
    urgentSafetyFlag: Boolean(record.urgentSafetyFlag),
  };
}

function mergeWorkflows(
  defaults: Record<string, CounselorCaseWorkflow>,
  saved?: Record<string, CounselorCaseWorkflow>
): Record<string, CounselorCaseWorkflow> {
  if (!saved) return { ...defaults };
  const merged: Record<string, CounselorCaseWorkflow> = { ...defaults };
  for (const [code, workflow] of Object.entries(saved)) {
    const base = defaults[code];
    merged[code] = {
      ...base,
      ...workflow,
      history:
        Array.isArray(workflow.history) && workflow.history.length > 0
          ? workflow.history
          : base?.history ?? [],
    };
  }
  return merged;
}

/**
 * LocalStorage persistence adapter preserving submitted check-ins, consent status,
 * counselor follow-up history, appointments, and private chat history across page refreshes.
 */
export function loadWellbeingState(): CampusWellState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<CampusWellState>;
    const defaults = getDefaultState();
    const activeStudent: StudentProfile =
      parsed.activeStudent && parsed.activeStudent.id && parsed.activeStudent.name
        ? { ...defaults.activeStudent, ...parsed.activeStudent }
        : defaults.activeStudent;

    // Normalize legacy sample check-ins so sample records never falsely claim counselorConsent
    // when studentConsent.hasGrantedCounselorConsent is false.
    const studentConsent = parsed.studentConsent
      ? { ...defaults.studentConsent, ...parsed.studentConsent }
      : defaults.studentConsent;

    const normalizedCheckIns = Array.isArray(parsed.checkIns)
      ? parsed.checkIns.map((entry) => {
          const normalized = normalizeCheckIn(entry);
          if (normalized.isSample && !studentConsent.hasGrantedCounselorConsent) {
            return { ...normalized, counselorConsent: false };
          }
          return normalized;
        })
      : defaults.checkIns;

    return {
      activeStudent,
      checkIns: normalizedCheckIns,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : defaults.alerts,
      supportRequests: Array.isArray(parsed.supportRequests)
        ? parsed.supportRequests
        : defaults.supportRequests,
      followUpByStudentCode: mergeWorkflows(
        defaults.followUpByStudentCode,
        parsed.followUpByStudentCode
      ),
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : defaults.appointments,
      chatMessages: (() => {
        if (!Array.isArray(parsed.chatMessages)) {
          return [createWelcomeChatMessage(activeStudent.firstName)];
        }
        const normalized = parsed.chatMessages
          .map((item, idx) => normalizeChatMessage(item, idx))
          .filter((item): item is SupportChatMessage => item !== null);
        return normalized.length > 0
          ? normalized
          : [createWelcomeChatMessage(activeStudent.firstName)];
      })(),
      studentConsent,
      settings: parsed.settings ? { ...defaults.settings, ...parsed.settings } : defaults.settings,
    };
  } catch {
    return getDefaultState();
  }
}

export function saveWellbeingState(state: CampusWellState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted iframe environments
  }
}

export function clearWellbeingState(): CampusWellState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return getDefaultState();
}

/**
 * Transparent non-diagnostic summary index derived from Mood, Stress (1-10), and Sleep Quality.
 */
export function calculatePhase2WellbeingScore(params: {
  moodLabel: MoodOption;
  stress: number;
  sleepQuality: SleepQualityOption;
}): { score: number; status: WellbeingStatus } {
  const moodNum = MOOD_TO_SCORE[params.moodLabel];
  const moodPart = (moodNum / 5) * 38;
  const stressPart = ((11 - params.stress) / 10) * 37;
  const sleepPart = SLEEP_QUALITY_TO_POINTS[params.sleepQuality];

  const score = Math.round(Math.min(100, Math.max(12, moodPart + stressPart + sleepPart)));

  if (score >= 68 && params.stress <= 5 && moodNum >= 3) {
    return { score, status: 'steady' };
  }
  if (score >= 48 && params.stress <= 7 && moodNum >= 2) {
    return { score, status: 'moderate' };
  }
  return { score, status: 'elevated' };
}
