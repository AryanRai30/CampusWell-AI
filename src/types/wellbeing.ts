export type AppView = 'landing' | 'app';

export type NavPageId =
  | 'dashboard'
  | 'checkin'
  | 'early-warning'
  | 'ai-assistant'
  | 'counselor'
  | 'analytics'
  | 'project-overview'
  | 'settings';

export type UserRole = 'student' | 'counselor';

export type WellbeingStatus = 'steady' | 'moderate' | 'elevated';

export type AlertPriority = 'high' | 'moderate' | 'reviewed';

export type SupportRequestStatus = 'pending' | 'assigned' | 'contacted';

export type MoodOption = 'Very Happy' | 'Good' | 'Neutral' | 'Stressed' | 'Very Low';

export type SleepQualityOption = 'Excellent' | 'Good' | 'Average' | 'Poor';

export type ContactChannelOption = 'In-Person' | 'Video Call' | 'Secure Message';

export interface CheckInEntry {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  label: string; // Short chart label e.g. "Nov 18"
  time: string; // e.g. "09:15 AM"
  submittedAtIso: string; // Exact ISO timestamp for sorting/display
  wellbeingScore: number; // 1-100 composite preview index
  mood: number; // 1-5 numeric equivalent
  moodLabel: MoodOption;
  stress: number; // 1-10 scale
  sleepQuality: SleepQualityOption;
  sleepHours: number; // Approximate hours for legacy trend continuity
  energy: number; // 1-5
  academicLoad: 'Manageable' | 'Busy' | 'Overwhelming';
  socialConnection: 'Connected' | 'Somewhat Isolated' | 'Isolated';
  primaryTag: string;
  note: string;
  requestedSupport: boolean;
  preferredChannel?: ContactChannelOption;
  counselorConsent: boolean;
  sharePriorHistoryConsent?: boolean;
  status: WellbeingStatus;
  isSample: boolean;
}

export interface StudentProfile {
  id: string;
  name: string;
  firstName: string;
  email?: string;
  department: string;
  year: string;
  advisor: string;
  checkInStreak: number;
  reminderCadence: 'Daily' | 'Twice Weekly' | 'Weekly';
  shareIndicatorsWithCounselors: boolean;
  isDemoProfile?: boolean;
}

export interface CounselorProfile {
  id: string;
  name: string;
  title: string;
  department: string;
  office: string;
}

export interface EarlyWarningAlert {
  id: string;
  studentCode: string;
  studentName: string;
  department: string;
  year: string;
  indicatorTitle: string;
  indicatorSummary: string;
  priority: AlertPriority;
  detectedAt: string;
  consecutiveFlaggedCheckIns: number;
  latestWellbeingScore: number;
  requestedSupport: boolean;
  followUpStatus: 'Needs Outreach' | 'Scheduled' | 'In Follow-up' | 'Resolved';
  assignedCounselor?: string;
}

export interface SupportRequest {
  id: string;
  studentCode: string;
  studentName: string;
  department: string;
  topic: string;
  preferredChannel: ContactChannelOption;
  submittedAt: string;
  waitTime: string;
  urgency: 'Priority' | 'Standard';
  status: SupportRequestStatus;
  assignedTo: string | null;
  studentNote: string;
  isSample?: boolean;
}

export interface SupportResource {
  id: string;
  title: string;
  category: string;
  availability: string;
  locationOrContact: string;
  description: string;
  responseTime: string;
}

export interface WeeklyCampusStat {
  week: string;
  steady: number;
  moderate: number;
  elevated: number;
  totalCheckIns: number;
}

export interface StressorBreakdown {
  factor: string;
  percentage: number;
  change: string;
}

export interface EarlyWarningRulePreview {
  id: string;
  name: string;
  signalType: string;
  threshold: string;
  actionPath: string;
  phaseTarget: string;
}

export interface AppSettingsState {
  reminderCadence: 'Daily' | 'Twice Weekly' | 'Weekly';
  reminderTime: string;
  emailDigest: boolean;
  counselorShareConsent: boolean;
  anonymousAnalyticsOptIn: boolean;
  demoLoadingPreview: boolean;
  demoEmptyPreview: boolean;
}

export type WarningLevel = 'GREEN' | 'YELLOW' | 'RED';

export type FollowUpStage = 'Needs Outreach' | 'Scheduled' | 'In Follow-up' | 'Resolved';

export interface FollowUpLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:15 AM"
  recordedAtIso: string;
  counselorName: string;
  stage: FollowUpStage;
  actionTaken: string;
  privateNote: string;
  appointmentSummary?: string;
}

export interface CounselorCaseWorkflow {
  stage: FollowUpStage;
  assignedCounselor?: string;
  updatedAt?: string;
  lastFollowUpDate?: string;
  privateNotes?: string;
  history?: FollowUpLogEntry[];
}

export type AppointmentStatus = 'Scheduled' | 'Rescheduled' | 'Completed' | 'Cancelled';

export interface CounselorAppointment {
  id: string;
  studentCode: string;
  studentName: string;
  department: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (24h input value)
  channel: ContactChannelOption;
  purpose: string;
  status: AppointmentStatus;
  counselorName: string;
  createdAt: string;
  updatedAt?: string;
  isDemoRecord?: boolean;
}

export type SupportChatSource = 'gemini' | 'fallback' | 'system';

export interface SupportChatMessage {
  id: string;
  sender: 'student' | 'assistant';
  text: string;
  timestamp: string;
  source?: SupportChatSource;
  model?: string;
  suggestedActivities?: string[];
  recommendedResources?: string[];
  encourageCounselor?: boolean;
  urgentSafetyFlag?: boolean;
}

export type TrendDirection = 'Improving' | 'Stable' | 'Worsening' | 'First Check-in';

export interface TrendSummary {
  direction: TrendDirection;
  stressDelta: number; // positive means stress increased (worsened)
  stressSummary: string;
  moodDelta: number; // positive means mood improved
  moodSummary: string;
  sleepDelta: number; // positive means sleep improved
  sleepSummary: string;
  whatChanged: string;
  whyItMatters: string;
  repeatedNegativeMoodCount: number;
  repeatedPoorSleepCount: number;
  consecutiveHighStressCount: number;
}

export interface WarningExplanation {
  explanation: string;
  contributingFactors: string[];
  recommendedNextSteps: string[];
  relevantResources: string[];
  source: 'rule-based' | 'gemini';
  model?: string;
}

export interface StudentCohortSeed {
  studentCode: string;
  studentName: string;
  department: string;
  year: string;
  counselorConsent: boolean;
  consentScope?: 'full-history' | 'consented-only' | 'none';
  isDemoRecord: boolean;
  checkIns: CheckInEntry[];
}

export interface StudentEarlyWarningRecord {
  studentCode: string;
  studentName: string;
  department: string;
  year: string;
  counselorConsent: boolean;
  consentScope: 'full-history' | 'consented-only' | 'none';
  isSharedWithCounselor: boolean;
  isDemoRecord: boolean; // false when backed by student's actual submitted check-in
  latestCheckIn: CheckInEntry;
  previousCheckIn: CheckInEntry | null;
  checkInHistory: CheckInEntry[];
  warningLevel: WarningLevel;
  supportPriorityLabel: string;
  studentFriendlyLabel: string;
  urgentSafetyFlag: boolean;
  triggeredReasons: string[];
  trend: TrendSummary;
  recommendedActionShort: string;
  ruleBasedCounselorExplanation: WarningExplanation;
  ruleBasedStudentExplanation: WarningExplanation;
}
