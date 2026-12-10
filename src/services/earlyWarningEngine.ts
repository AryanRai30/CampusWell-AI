import { DEMO_STUDENT, SUPPORT_RESOURCES } from '../data/demoData';
import {
  CheckInEntry,
  MoodOption,
  SleepQualityOption,
  StudentCohortSeed,
  StudentEarlyWarningRecord,
  StudentProfile,
  TrendDirection,
  TrendSummary,
  WarningExplanation,
  WarningLevel,
} from '../types/wellbeing';
import {
  calculatePhase2WellbeingScore,
  MOOD_TO_SCORE,
  SLEEP_QUALITY_TO_HOURS,
} from './wellbeingStore';
import { extractSafeErrorMessage, toSafeString, toSafeStringArray } from '../utils/safeText';

const SLEEP_RANK: Record<SleepQualityOption, number> = {
  Poor: 1,
  Average: 2,
  Good: 3,
  Excellent: 4,
};

const NEGATIVE_MOODS = new Set<MoodOption>(['Stressed', 'Very Low']);

const URGENT_SAFETY_PATTERNS = [
  /\b(hurt myself|harm myself|self[- ]?harm|end my life|kill myself|suicid|not safe|immediate danger|want to disappear|can't go on)\b/i,
];

export function hasUrgentSafetySignal(note: string): boolean {
  if (!note) return false;
  return URGENT_SAFETY_PATTERNS.some((pattern) => pattern.test(note));
}

export interface ThresholdRuleDoc {
  level: WarningLevel;
  title: string;
  summary: string;
  criteria: string[];
  recommendedResponse: string;
}

export const EARLY_WARNING_THRESHOLD_DOCS: ThresholdRuleDoc[] = [
  {
    level: 'GREEN',
    title: 'Green – Normal',
    summary: 'No significant concerning pattern detected in recent voluntary check-ins.',
    criteria: [
      'Current stress level is 1–5 out of 10.',
      'Mood is Neutral, Good, or Very Happy without repeated negative reflections.',
      'No sharp worsening stress jump (+2 or more) or repeated poor sleep.',
      'No active counselor outreach request pending.',
    ],
    recommendedResponse:
      'Display a positive wellbeing status and encourage steady, voluntary check-in habits.',
  },
  {
    level: 'YELLOW',
    title: 'Yellow – Needs Attention',
    summary: 'Moderately elevated strain or a worsening pattern across recent check-ins.',
    criteria: [
      'Moderately elevated stress level (6–7 out of 10).',
      'Worsening trend: stress rose by +2 or more points from the prior check-in.',
      'Mood rated Stressed or Very Low, or 2+ negative mood selections in the last 3 check-ins.',
      'Repeated Poor sleep (2+ of last 3 check-ins) or sleep dropped to Poor.',
    ],
    recommendedResponse:
      'Offer supportive campus resources (Academic Coaching, Peer Wellness) and encourage voluntary monitoring.',
  },
  {
    level: 'RED',
    title: 'Red – Priority Follow-up',
    summary: 'High support priority requiring timely, compassionate human counselor follow-up.',
    criteria: [
      'Student explicitly selected "I would like to speak with a counselor." (Never overridden by numerical score.)',
      'Urgent safety language detected in reflection (immediate human/emergency guidance surfaced).',
      'Very high current stress level (8–10 out of 10).',
      'Repeated concerning pattern: 2+ consecutive high-stress check-ins (7+) or repeated negative mood with Poor sleep.',
      'Rapid worsening: stress increased by +3 or more points to 7+, or Very Low mood paired with Poor sleep.',
    ],
    recommendedResponse:
      'Prioritize timely human counselor outreach (with consent) and surface 24/7 Student Care Line.',
  },
];

function computeTrendSummary(history: CheckInEntry[]): TrendSummary {
  const latest = history[history.length - 1];
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const recentWindow = history.slice(-3);

  const repeatedNegativeMoodCount = recentWindow.filter((c) =>
    NEGATIVE_MOODS.has(c.moodLabel)
  ).length;
  const repeatedPoorSleepCount = recentWindow.filter(
    (c) => c.sleepQuality === 'Poor'
  ).length;

  let consecutiveHighStressCount = 0;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (history[i].stress >= 7) {
      consecutiveHighStressCount += 1;
    } else {
      break;
    }
  }

  if (!previous) {
    return {
      direction: 'First Check-in',
      stressDelta: 0,
      stressSummary: `Baseline stress recorded at ${latest.stress}/10`,
      moodDelta: 0,
      moodSummary: `Initial mood recorded as ${latest.moodLabel}`,
      sleepDelta: 0,
      sleepSummary: `Initial sleep quality recorded as ${latest.sleepQuality}`,
      whatChanged: 'This is the first recorded check-in, establishing a personal wellbeing baseline.',
      whyItMatters:
        'Future voluntary check-ins will compare against this baseline to spot helpful recovery or emerging strain early.',
      repeatedNegativeMoodCount,
      repeatedPoorSleepCount,
      consecutiveHighStressCount,
    };
  }

  const stressDelta = latest.stress - previous.stress;
  const moodDelta = MOOD_TO_SCORE[latest.moodLabel] - MOOD_TO_SCORE[previous.moodLabel];
  const sleepDelta = SLEEP_RANK[latest.sleepQuality] - SLEEP_RANK[previous.sleepQuality];

  const stressSummary =
    stressDelta > 0
      ? `Stress increased by +${stressDelta} (${previous.stress}/10 → ${latest.stress}/10)`
      : stressDelta < 0
      ? `Stress eased by ${stressDelta} (${previous.stress}/10 → ${latest.stress}/10)`
      : `Stress held steady at ${latest.stress}/10`;

  const moodSummary =
    moodDelta > 0
      ? `Mood improved (${previous.moodLabel} → ${latest.moodLabel})`
      : moodDelta < 0
      ? `Mood declined (${previous.moodLabel} → ${latest.moodLabel})`
      : `Mood remained ${latest.moodLabel}`;

  const sleepSummary =
    sleepDelta > 0
      ? `Sleep quality improved (${previous.sleepQuality} → ${latest.sleepQuality})`
      : sleepDelta < 0
      ? `Sleep quality declined (${previous.sleepQuality} → ${latest.sleepQuality})`
      : `Sleep quality remained ${latest.sleepQuality}`;

  // Composite worsening vs improving check
  let worsenSignals = 0;
  let improveSignals = 0;
  if (stressDelta >= 2) worsenSignals += 2;
  else if (stressDelta === 1) worsenSignals += 1;
  else if (stressDelta <= -2) improveSignals += 2;
  else if (stressDelta === -1) improveSignals += 1;

  if (moodDelta <= -1) worsenSignals += 1;
  else if (moodDelta >= 1) improveSignals += 1;

  if (sleepDelta <= -1) worsenSignals += 1;
  else if (sleepDelta >= 1) improveSignals += 1;

  let direction: TrendDirection = 'Stable';
  if (worsenSignals >= 2 && worsenSignals > improveSignals) {
    direction = 'Worsening';
  } else if (improveSignals >= 2 && improveSignals > worsenSignals) {
    direction = 'Improving';
  }

  const changeParts: string[] = [];
  if (stressDelta !== 0) changeParts.push(stressSummary);
  if (moodDelta !== 0) changeParts.push(moodSummary);
  if (sleepDelta !== 0) changeParts.push(sleepSummary);

  const whatChanged =
    changeParts.length > 0
      ? changeParts.join('; ') + '.'
      : `Mood (${latest.moodLabel}), stress (${latest.stress}/10), and sleep (${latest.sleepQuality}) remained consistent since ${previous.date}.`;

  let whyItMatters =
    'Steady check-in patterns suggest your current routines are supporting consistent day-to-day balance.';
  if (direction === 'Worsening') {
    whyItMatters =
      'When stress rises alongside declining sleep or mood over consecutive check-ins, early supportive adjustments can prevent deeper burnout later in the term.';
  } else if (direction === 'Improving') {
    whyItMatters =
      'Recent recovery in stress, mood, or rest is a positive indicator that supportive habits or pacing adjustments are helping.';
  } else if (latest.stress >= 7 || repeatedNegativeMoodCount >= 2) {
    whyItMatters =
      'Even when scores look steady from the last entry, sustained strain across multiple check-ins signals a helpful moment to connect with campus resources.';
  }

  return {
    direction,
    stressDelta,
    stressSummary,
    moodDelta,
    moodSummary,
    sleepDelta,
    sleepSummary,
    whatChanged,
    whyItMatters,
    repeatedNegativeMoodCount,
    repeatedPoorSleepCount,
    consecutiveHighStressCount,
  };
}

function buildRuleBasedExplanation(params: {
  audience: 'student' | 'counselor';
  level: WarningLevel;
  latest: CheckInEntry;
  trend: TrendSummary;
  reasons: string[];
  urgentSafetyFlag: boolean;
}): WarningExplanation {
  const { audience, level, latest, trend, reasons, urgentSafetyFlag } = params;

  const relevantResources: string[] = [];
  if (urgentSafetyFlag || level === 'RED') {
    relevantResources.push(
      '24/7 Student Care & Support Line — Call or text (555) 234-9900',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 (Same-day triage)'
    );
  }
  if (latest.stress >= 6 || trend.stressDelta >= 2) {
    relevantResources.push('Academic Coaching & Exam Pacing — Commons Library, Room 114');
  }
  if (latest.sleepQuality === 'Poor' || latest.moodLabel === 'Very Low' || level !== 'RED') {
    relevantResources.push('Peer Wellness & Mindfulness Circles — Student Union Lounge B');
  }
  if (relevantResources.length < 2) {
    relevantResources.push(
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210',
      'Peer Wellness & Mindfulness Circles — Student Union Lounge B'
    );
  }

  const uniqueResources = Array.from(new Set(relevantResources)).slice(0, 3);

  if (urgentSafetyFlag) {
    return {
      explanation:
        audience === 'student'
          ? 'Your recent reflection suggests you may be going through a very difficult moment. Please connect directly with a trusted person or immediate 24/7 campus or emergency support right away—you do not have to carry this alone.'
          : 'Priority safety guardrail triggered from student reflection phrasing. Immediate human-led outreach and emergency protocol verification are prioritized over automated analysis.',
      contributingFactors: reasons,
      recommendedNextSteps:
        audience === 'student'
          ? [
              'Call or text the 24/7 Student Care Line at (555) 234-9900 right now.',
              'If you are in immediate danger, contact emergency services (911) or the 988 Lifeline immediately.',
              'Reach out to a trusted friend, resident advisor, or campus counselor today.',
            ]
          : [
              'Initiate immediate human counselor outreach following campus care protocol.',
              'Verify student safety and connect directly with 24/7 on-call clinical staff.',
              'Document consent-respecting follow-up plan with student care leadership.',
            ],
      relevantResources: [
        '24/7 Student Care & Support Line — (555) 234-9900',
        '988 Suicide & Crisis Lifeline (Call or Text 988) / Emergency 911',
        'Campus Counseling & Wellness Center — Alder Hall, Suite 210',
      ],
      source: 'rule-based',
    };
  }

  if (level === 'RED') {
    return {
      explanation:
        audience === 'student'
          ? latest.requestedSupport
            ? `Thank you for letting us know you would like to speak with a counselor. Your check-in (${latest.moodLabel} mood, stress ${latest.stress}/10) has been prioritized so a campus care counselor can connect with you soon.`
            : `Your recent check-ins show elevated strain (${latest.moodLabel} mood, stress ${latest.stress}/10, ${latest.sleepQuality.toLowerCase()} sleep). Reaching out to a campus counselor or support specialist now can give you practical, confidential breathing room.`
          : latest.requestedSupport
          ? `High support priority: student explicitly requested counselor outreach alongside ${latest.moodLabel.toLowerCase()} mood and stress rated ${latest.stress}/10. ${trend.whatChanged}`
          : `Priority follow-up recommended based on elevated or repeated strain signals (${latest.moodLabel} mood, stress ${latest.stress}/10, ${latest.sleepQuality.toLowerCase()} sleep). ${trend.whatChanged}`,
      contributingFactors: reasons,
      recommendedNextSteps:
        audience === 'student'
          ? [
              'Connect with a Campus Counseling specialist for a confidential 20-minute check-in.',
              'If stress feels heavy after hours, call or text the 24/7 Student Care Line at (555) 234-9900.',
              'Consider lightening non-essential commitments for the next 48 hours and prioritizing rest.',
            ]
          : [
              'Assign a counselor for same-day compassionate outreach via the student’s preferred channel.',
              'Review recent trend shifts before reaching out to offer targeted academic or sleep support.',
              'Schedule a brief follow-up check-in within 3–5 days after initial contact.',
            ],
      relevantResources: uniqueResources,
      source: 'rule-based',
    };
  }

  if (level === 'YELLOW') {
    return {
      explanation:
        audience === 'student'
          ? `Your recent check-ins show some extra strain building up (${latest.moodLabel} mood, stress ${latest.stress}/10, ${latest.sleepQuality.toLowerCase()} sleep). This is a helpful early cue to slow down, lean on campus resources, or chat with a counselor if it would help.`
          : `Moderate attention recommended: student check-ins show elevated strain or a worsening shift (${latest.moodLabel} mood, stress ${latest.stress}/10). ${trend.whatChanged}`,
      contributingFactors: reasons,
      recommendedNextSteps:
        audience === 'student'
          ? [
              'Check in again in 2–3 days to see whether stress and sleep begin to settle.',
              'Try a free Academic Coaching session or drop into a Peer Wellness Circle this week.',
              'Reach out to a campus counselor anytime if workload or sleep strain persists.',
            ]
          : [
              'Keep on active monitoring watchlist and check next voluntary reflection within 5 days.',
              'Share non-intrusive academic pacing or sleep recovery resources if consented.',
              'Escalate to direct outreach if stress rises further or a support request is logged.',
            ],
      relevantResources: uniqueResources,
      source: 'rule-based',
    };
  }

  return {
    explanation:
      audience === 'student'
        ? `Your recent check-ins look steady and balanced (${latest.moodLabel} mood, stress ${latest.stress}/10, ${latest.sleepQuality.toLowerCase()} sleep). Continuing brief voluntary check-ins helps you notice what routines keep you feeling grounded.`
        : `Normal support priority: recent check-ins show steady balance (${latest.moodLabel} mood, stress ${latest.stress}/10, ${latest.sleepQuality.toLowerCase()} sleep) with no concerning downward trend.`,
    contributingFactors:
      reasons.length > 0
        ? reasons
        : [
            `Manageable stress rating (${latest.stress}/10)`,
            `Positive or steady mood (${latest.moodLabel})`,
            `Adequate rest (${latest.sleepQuality} sleep quality)`,
          ],
    recommendedNextSteps:
      audience === 'student'
        ? [
            'Keep up your regular voluntary check-in cadence once or twice a week.',
            'Protect the sleep and study pacing habits that are working well for you.',
            'Remember campus resources remain open anytime your semester gets busier.',
          ]
        : [
            'No immediate outreach required; continue normal voluntary check-in cadence.',
            'Include de-identified check-in in campus aggregate wellness trends.',
          ],
    relevantResources: uniqueResources,
    source: 'rule-based',
  };
}

/**
 * Deterministic, transparent rule-based Early Warning analyzer for a single student's check-in history.
 */
export function analyzeStudentWellbeing(
  seed: StudentCohortSeed
): StudentEarlyWarningRecord {
  const sortedHistory = seed.checkIns
    .slice()
    .sort((a, b) => a.submittedAtIso.localeCompare(b.submittedAtIso));

  const latest = sortedHistory[sortedHistory.length - 1];
  const previous = sortedHistory.length > 1 ? sortedHistory[sortedHistory.length - 2] : null;
  const trend = computeTrendSummary(sortedHistory);
  const urgentSafetyFlag = hasUrgentSafetySignal(latest.note);

  const redReasons: string[] = [];
  const yellowReasons: string[] = [];

  // RED rules — explicit support requests & urgent safety are never overridden by numeric scores
  if (urgentSafetyFlag) {
    redReasons.push(
      'Reflection note contains urgent safety language requiring immediate human support'
    );
  }
  if (latest.requestedSupport) {
    redReasons.push('Student explicitly requested to speak with a campus counselor');
  }
  if (latest.stress >= 8) {
    redReasons.push(`Very high current stress level reported (${latest.stress}/10)`);
  }
  if (trend.consecutiveHighStressCount >= 2) {
    redReasons.push(
      `${trend.consecutiveHighStressCount} consecutive check-ins with high stress (7+/10)`
    );
  }
  if (trend.repeatedNegativeMoodCount >= 2 && latest.sleepQuality === 'Poor') {
    redReasons.push(
      `Repeated negative mood (${trend.repeatedNegativeMoodCount} of last 3 check-ins) paired with Poor sleep`
    );
  }
  if (trend.stressDelta >= 3 && latest.stress >= 7) {
    redReasons.push(
      `Sharp stress spike (+${trend.stressDelta} points since previous check-in to ${latest.stress}/10)`
    );
  }
  if (latest.moodLabel === 'Very Low' && latest.sleepQuality === 'Poor') {
    redReasons.push('Very Low mood combined with Poor sleep quality');
  }

  // YELLOW rules
  if (latest.stress >= 6 && latest.stress <= 7) {
    yellowReasons.push(`Moderately elevated stress level (${latest.stress}/10)`);
  }
  if (trend.stressDelta >= 2) {
    yellowReasons.push(
      `Worsening stress trend (+${trend.stressDelta} points since ${previous?.date ?? 'prior entry'})`
    );
  }
  if (NEGATIVE_MOODS.has(latest.moodLabel)) {
    yellowReasons.push(`Current mood recorded as ${latest.moodLabel}`);
  }
  if (trend.repeatedNegativeMoodCount >= 2) {
    yellowReasons.push(
      `Repeated negative mood selections (${trend.repeatedNegativeMoodCount} of last 3 check-ins)`
    );
  }
  if (trend.repeatedPoorSleepCount >= 2) {
    yellowReasons.push(
      `Repeated Poor sleep quality (${trend.repeatedPoorSleepCount} of last 3 check-ins)`
    );
  } else if (latest.sleepQuality === 'Poor') {
    yellowReasons.push('Current sleep quality rated Poor');
  } else if (trend.sleepDelta <= -2) {
    yellowReasons.push(trend.sleepSummary);
  }

  let warningLevel: WarningLevel = 'GREEN';
  let triggeredReasons: string[] = [];

  if (redReasons.length > 0) {
    warningLevel = 'RED';
    triggeredReasons = Array.from(new Set([...redReasons, ...yellowReasons])).slice(0, 4);
  } else if (yellowReasons.length > 0) {
    warningLevel = 'YELLOW';
    triggeredReasons = Array.from(new Set(yellowReasons)).slice(0, 4);
  } else {
    warningLevel = 'GREEN';
    triggeredReasons = [
      `Balanced stress level (${latest.stress}/10)`,
      `Steady mood (${latest.moodLabel}) and ${latest.sleepQuality.toLowerCase()} sleep`,
    ];
  }

  const supportPriorityLabel =
    warningLevel === 'RED'
      ? 'Red – Priority Follow-up'
      : warningLevel === 'YELLOW'
      ? 'Yellow – Needs Attention'
      : 'Green – Normal';

  const studentFriendlyLabel =
    warningLevel === 'RED'
      ? 'Priority Support Recommended'
      : warningLevel === 'YELLOW'
      ? 'Extra Care & Monitoring Helpful'
      : 'Steady & On Track';

  const recommendedActionShort =
    urgentSafetyFlag
      ? 'Immediate human & 24/7 care protocol'
      : warningLevel === 'RED'
      ? latest.requestedSupport
        ? 'Same-day counselor outreach (requested)'
        : 'Timely counselor follow-up outreach'
      : warningLevel === 'YELLOW'
      ? 'Monitor trend & share campus resources'
      : 'Encourage regular voluntary check-ins';

  const consentScope: 'full-history' | 'consented-only' | 'none' =
    seed.consentScope ?? (seed.counselorConsent ? 'full-history' : 'none');

  return {
    studentCode: seed.studentCode,
    studentName: seed.studentName,
    department: seed.department,
    year: seed.year,
    counselorConsent: seed.counselorConsent,
    consentScope,
    isSharedWithCounselor: Boolean(seed.counselorConsent && consentScope !== 'none'),
    isDemoRecord: seed.isDemoRecord,
    latestCheckIn: latest,
    previousCheckIn: previous,
    checkInHistory: sortedHistory,
    warningLevel,
    supportPriorityLabel,
    studentFriendlyLabel,
    urgentSafetyFlag,
    triggeredReasons,
    trend,
    recommendedActionShort,
    ruleBasedCounselorExplanation: buildRuleBasedExplanation({
      audience: 'counselor',
      level: warningLevel,
      latest,
      trend,
      reasons: triggeredReasons,
      urgentSafetyFlag,
    }),
    ruleBasedStudentExplanation: buildRuleBasedExplanation({
      audience: 'student',
      level: warningLevel,
      latest,
      trend,
      reasons: triggeredReasons,
      urgentSafetyFlag,
    }),
  };
}

function makeDemoCheckIn(params: {
  id: string;
  date: string;
  label: string;
  time: string;
  moodLabel: MoodOption;
  stress: number;
  sleepQuality: SleepQualityOption;
  requestedSupport?: boolean;
  note?: string;
}): CheckInEntry {
  const { score, status } = calculatePhase2WellbeingScore({
    moodLabel: params.moodLabel,
    stress: params.stress,
    sleepQuality: params.sleepQuality,
  });
  return {
    id: params.id,
    date: params.date,
    label: params.label,
    time: params.time,
    submittedAtIso: `${params.date}T09:00:00.000Z`,
    wellbeingScore: score,
    mood: MOOD_TO_SCORE[params.moodLabel],
    moodLabel: params.moodLabel,
    stress: params.stress,
    sleepQuality: params.sleepQuality,
    sleepHours: SLEEP_QUALITY_TO_HOURS[params.sleepQuality],
    energy: params.sleepQuality === 'Excellent' ? 5 : params.sleepQuality === 'Good' ? 4 : params.sleepQuality === 'Average' ? 3 : 2,
    academicLoad: params.stress >= 8 ? 'Overwhelming' : params.stress >= 5 ? 'Busy' : 'Manageable',
    socialConnection: params.moodLabel === 'Very Low' ? 'Isolated' : 'Connected',
    primaryTag: params.requestedSupport ? 'Counselor Support Requested' : 'Voluntary Check-in',
    note: params.note ?? '',
    requestedSupport: Boolean(params.requestedSupport),
    counselorConsent: true,
    status,
    isSample: true,
  };
}

/**
 * Realistic multi-check-in demo cohort so the Counselor Early Warning Dashboard
 * demonstrates live rule-based & trend analysis across Green, Yellow, and Red tiers.
 * Note: Maya Lin (CW-2048) is NEVER duplicated here — her record is always built live from state.checkIns.
 */
const DEMO_COHORT_SEEDS: StudentCohortSeed[] = [
  {
    studentCode: 'CW-1842',
    studentName: 'Jordan Rivera',
    department: 'Mechanical Engineering',
    year: 'Sophomore',
    counselorConsent: true,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'jr-1',
        date: '2026-11-26',
        label: 'Nov 26',
        time: '09:10 AM',
        moodLabel: 'Neutral',
        stress: 6,
        sleepQuality: 'Average',
      }),
      makeDemoCheckIn({
        id: 'jr-2',
        date: '2026-12-03',
        label: 'Dec 03',
        time: '08:45 AM',
        moodLabel: 'Stressed',
        stress: 8,
        sleepQuality: 'Poor',
      }),
      makeDemoCheckIn({
        id: 'jr-3',
        date: '2026-12-09',
        label: 'Dec 09',
        time: '08:20 AM',
        moodLabel: 'Stressed',
        stress: 9,
        sleepQuality: 'Poor',
        requestedSupport: true,
        note: 'Having trouble sleeping ahead of thermodynamics finals and would appreciate a quick strategy session.',
      }),
    ],
  },
  {
    studentCode: 'CW-3091',
    studentName: 'Aisha Patel',
    department: 'Biomedical Sciences',
    year: 'Freshman',
    counselorConsent: true,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'ap-1',
        date: '2026-11-25',
        label: 'Nov 25',
        time: '10:00 AM',
        moodLabel: 'Neutral',
        stress: 5,
        sleepQuality: 'Good',
      }),
      makeDemoCheckIn({
        id: 'ap-2',
        date: '2026-12-02',
        label: 'Dec 02',
        time: '09:30 AM',
        moodLabel: 'Stressed',
        stress: 7,
        sleepQuality: 'Average',
      }),
      makeDemoCheckIn({
        id: 'ap-3',
        date: '2026-12-09',
        label: 'Dec 09',
        time: '07:45 AM',
        moodLabel: 'Very Low',
        stress: 8,
        sleepQuality: 'Poor',
        requestedSupport: true,
        note: 'Feeling disconnected on campus this month and would like to talk about peer groups.',
      }),
    ],
  },
  {
    studentCode: 'CW-2715',
    studentName: 'Daniel Okafor',
    department: 'Economics',
    year: 'Senior',
    counselorConsent: true,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'do-1',
        date: '2026-11-24',
        label: 'Nov 24',
        time: '04:00 PM',
        moodLabel: 'Good',
        stress: 4,
        sleepQuality: 'Good',
      }),
      makeDemoCheckIn({
        id: 'do-2',
        date: '2026-12-01',
        label: 'Dec 01',
        time: '04:10 PM',
        moodLabel: 'Neutral',
        stress: 5,
        sleepQuality: 'Average',
      }),
      makeDemoCheckIn({
        id: 'do-3',
        date: '2026-12-08',
        label: 'Dec 08',
        time: '04:15 PM',
        moodLabel: 'Stressed',
        stress: 8,
        sleepQuality: 'Average',
        note: 'Thesis draft and final exams overlapped this week.',
      }),
    ],
  },
  {
    studentCode: 'CW-1490',
    studentName: 'Chloe Bennett',
    department: 'Architecture',
    year: 'Junior',
    counselorConsent: true,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'cb-1',
        date: '2026-11-27',
        label: 'Nov 27',
        time: '11:00 AM',
        moodLabel: 'Good',
        stress: 4,
        sleepQuality: 'Good',
      }),
      makeDemoCheckIn({
        id: 'cb-2',
        date: '2026-12-04',
        label: 'Dec 04',
        time: '11:20 AM',
        moodLabel: 'Neutral',
        stress: 6,
        sleepQuality: 'Average',
      }),
      makeDemoCheckIn({
        id: 'cb-3',
        date: '2026-12-08',
        label: 'Dec 08',
        time: '11:30 AM',
        moodLabel: 'Stressed',
        stress: 7,
        sleepQuality: 'Average',
        note: 'Long studio hours for model critique.',
      }),
    ],
  },
  {
    studentCode: 'CW-2284',
    studentName: 'Liam Chen',
    department: 'Psychology',
    year: 'Sophomore',
    counselorConsent: false,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'lc-1',
        date: '2026-11-22',
        label: 'Nov 22',
        time: '02:00 PM',
        moodLabel: 'Good',
        stress: 4,
        sleepQuality: 'Average',
      }),
      makeDemoCheckIn({
        id: 'lc-2',
        date: '2026-11-30',
        label: 'Nov 30',
        time: '02:15 PM',
        moodLabel: 'Neutral',
        stress: 6,
        sleepQuality: 'Poor',
      }),
      makeDemoCheckIn({
        id: 'lc-3',
        date: '2026-12-07',
        label: 'Dec 07',
        time: '02:10 PM',
        moodLabel: 'Neutral',
        stress: 6,
        sleepQuality: 'Poor',
      }),
    ],
  },
  {
    studentCode: 'CW-1129',
    studentName: 'Sofia Alvarez',
    department: 'Nursing',
    year: 'Junior',
    counselorConsent: true,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'sa-1',
        date: '2026-11-23',
        label: 'Nov 23',
        time: '09:30 AM',
        moodLabel: 'Stressed',
        stress: 7,
        sleepQuality: 'Average',
      }),
      makeDemoCheckIn({
        id: 'sa-2',
        date: '2026-12-01',
        label: 'Dec 01',
        time: '09:35 AM',
        moodLabel: 'Good',
        stress: 5,
        sleepQuality: 'Good',
      }),
      makeDemoCheckIn({
        id: 'sa-3',
        date: '2026-12-08',
        label: 'Dec 08',
        time: '09:40 AM',
        moodLabel: 'Good',
        stress: 3,
        sleepQuality: 'Excellent',
      }),
    ],
  },
  {
    studentCode: 'CW-3552',
    studentName: 'Priya Nair',
    department: 'Data Science',
    year: 'Senior',
    counselorConsent: true,
    isDemoRecord: true,
    checkIns: [
      makeDemoCheckIn({
        id: 'pn-1',
        date: '2026-11-28',
        label: 'Nov 28',
        time: '01:05 PM',
        moodLabel: 'Good',
        stress: 4,
        sleepQuality: 'Good',
      }),
      makeDemoCheckIn({
        id: 'pn-2',
        date: '2026-12-06',
        label: 'Dec 06',
        time: '01:10 PM',
        moodLabel: 'Very Happy',
        stress: 3,
        sleepQuality: 'Excellent',
      }),
    ],
  },
];

/**
 * Builds the complete analyzed Early Warning dataset combining the active student's live
 * check-ins (no duplicates!) with the demo cohort, sorted by priority (RED -> YELLOW -> GREEN).
 */
export function buildEarlyWarningDataset(params: {
  studentCheckIns: CheckInEntry[];
  activeStudent?: StudentProfile;
  studentConsent: {
    hasGrantedCounselorConsent: boolean;
    sharePriorHistory: boolean;
    grantedAt?: string;
  };
}): {
  studentRecord: StudentEarlyWarningRecord | null;
  counselorStudentRecord: StudentEarlyWarningRecord | null;
  sharedCounselorRecords: StudentEarlyWarningRecord[];
  allRecords: StudentEarlyWarningRecord[];
  counts: { total: number; green: number; yellow: number; red: number };
  sharedCounts: { total: number; green: number; yellow: number; red: number };
  privateOnlyCount: number;
} {
  const { studentCheckIns, studentConsent } = params;
  const student = params.activeStudent ?? DEMO_STUDENT;

  // 1. Private analysis for the logged-in student (ALWAYS includes all of their own check-ins)
  let studentRecord: StudentEarlyWarningRecord | null = null;
  if (studentCheckIns.length > 0) {
    const hasRealSubmission = studentCheckIns.some((c) => !c.isSample);
    studentRecord = analyzeStudentWellbeing({
      studentCode: student.id,
      studentName: student.name,
      department: student.department,
      year: student.year,
      counselorConsent: studentConsent.hasGrantedCounselorConsent,
      consentScope: studentConsent.hasGrantedCounselorConsent
        ? studentConsent.sharePriorHistory
          ? 'full-history'
          : 'consented-only'
        : 'none',
      isDemoRecord: Boolean(student.isDemoProfile && !hasRealSubmission),
      checkIns: studentCheckIns,
    });
  }

  // 2. Counselor-visible analysis for the logged-in student (ONLY built if consent was granted)
  let counselorStudentRecord: StudentEarlyWarningRecord | null = null;
  if (studentConsent.hasGrantedCounselorConsent && studentCheckIns.length > 0) {
    const grantedMs = studentConsent.grantedAt ? Date.parse(studentConsent.grantedAt) : Number.POSITIVE_INFINITY;
    const consentedSubset = studentCheckIns.filter(
      (entry) => !entry.isSample && (entry.counselorConsent || entry.requestedSupport)
    );
    const priorAndConsentedSubset = studentCheckIns.filter((entry) => {
      if (entry.counselorConsent || entry.requestedSupport) return true;
      if (entry.isSample) return true;
      const entryMs = Date.parse(entry.submittedAtIso);
      return Number.isNaN(entryMs) || entryMs <= grantedMs;
    });
    const sharedHistory = studentConsent.sharePriorHistory
      ? priorAndConsentedSubset
      : consentedSubset.length > 0
      ? consentedSubset
      : [studentCheckIns[studentCheckIns.length - 1]];

    if (sharedHistory.length > 0) {
      const hasRealSharedSubmission = sharedHistory.some((c) => !c.isSample);
      counselorStudentRecord = analyzeStudentWellbeing({
        studentCode: student.id,
        studentName: student.name,
        department: student.department,
        year: student.year,
        counselorConsent: true,
        consentScope: studentConsent.sharePriorHistory ? 'full-history' : 'consented-only',
        isDemoRecord: Boolean(student.isDemoProfile && !hasRealSharedSubmission),
        checkIns: sharedHistory,
      });
    }
  }

  // 3. Demo cohort records (analyzed with the exact same single engine)
  const demoRecords = DEMO_COHORT_SEEDS.map((seed) => analyzeStudentWellbeing(seed));

  const priorityRank: Record<WarningLevel, number> = { RED: 0, YELLOW: 1, GREEN: 2 };
  const sortRecords = (records: StudentEarlyWarningRecord[]) => {
    const dedupedMap = new Map<string, StudentEarlyWarningRecord>();
    for (const record of records) {
      if (!dedupedMap.has(record.studentCode)) {
        dedupedMap.set(record.studentCode, record);
      }
    }
    return Array.from(dedupedMap.values()).sort((a, b) => {
      // Real student submissions appear cleanly prioritized within the same warning level
      const rankDiff = priorityRank[a.warningLevel] - priorityRank[b.warningLevel];
      if (rankDiff !== 0) return rankDiff;
      if (a.isDemoRecord !== b.isDemoRecord) return a.isDemoRecord ? 1 : -1;
      return b.latestCheckIn.stress - a.latestCheckIn.stress;
    });
  };

  // All analyzed records (used strictly for anonymized campus-wide aggregate counts)
  const allRecords = sortRecords(
    studentRecord ? [studentRecord, ...demoRecords] : demoRecords
  );

  // Strictly consent-shared records visible to authorized counselors
  const sharedDemoRecords = demoRecords.filter((rec) => rec.isSharedWithCounselor);
  const sharedCounselorRecords = sortRecords(
    counselorStudentRecord
      ? [counselorStudentRecord, ...sharedDemoRecords]
      : sharedDemoRecords
  );

  const summarizeCounts = (records: StudentEarlyWarningRecord[]) => ({
    total: records.length,
    green: records.filter((r) => r.warningLevel === 'GREEN').length,
    yellow: records.filter((r) => r.warningLevel === 'YELLOW').length,
    red: records.filter((r) => r.warningLevel === 'RED').length,
  });

  const counts = summarizeCounts(allRecords);
  const sharedCounts = summarizeCounts(sharedCounselorRecords);
  const privateOnlyCount = Math.max(0, counts.total - sharedCounts.total);

  return {
    studentRecord,
    counselorStudentRecord,
    sharedCounselorRecords,
    allRecords,
    counts,
    sharedCounts,
    privateOnlyCount,
  };
}

/**
 * Calls the server-side Gemini explanation endpoint.
 * Never exposes API keys in the browser and propagates failures honestly so the UI
 * can transparently display the verified rule-based fallback.
 */
export async function fetchGeminiEarlyWarningExplanation(params: {
  record: StudentEarlyWarningRecord;
  audience: 'student' | 'counselor';
}): Promise<
  | { ok: true; data: WarningExplanation }
  | { ok: false; errorMessage: string }
> {
  const { record, audience } = params;
  try {
    const response = await fetch('/api/early-warning/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warningLevel: record.warningLevel,
        audience,
        moodLabel: record.latestCheckIn.moodLabel,
        stress: record.latestCheckIn.stress,
        sleepQuality: record.latestCheckIn.sleepQuality,
        requestedSupport: record.latestCheckIn.requestedSupport,
        urgentSafetyFlag: record.urgentSafetyFlag,
        trendSummary: `${record.trend.whatChanged} ${record.trend.whyItMatters}`,
        triggeredReasons: record.triggeredReasons,
        availableResources: SUPPORT_RESOURCES.map(
          (res) => `${res.title} (${res.locationOrContact})`
        ),
      }),
    });

    const rawBody = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      const rawJson: unknown = rawBody ? JSON.parse(rawBody) : null;
      if (rawJson && typeof rawJson === 'object' && !Array.isArray(rawJson)) {
        parsed = rawJson as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }

    const safeExplanation = parsed ? toSafeString(parsed.explanation, '').trim() : '';

    if (!response.ok || !parsed || !safeExplanation) {
      const defaultMsg =
        'Gemini AI explanation is unavailable right now. Showing verified rule-based analysis.';
      return {
        ok: false,
        errorMessage: parsed ? extractSafeErrorMessage(parsed, defaultMsg) : defaultMsg,
      };
    }

    const contributingFactors = toSafeStringArray(parsed.contributingFactors);
    const recommendedNextSteps = toSafeStringArray(parsed.recommendedNextSteps);
    const relevantResources = toSafeStringArray(parsed.relevantResources);
    const safeModel =
      toSafeString(parsed.model, 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite';

    return {
      ok: true,
      data: {
        explanation: safeExplanation,
        contributingFactors:
          contributingFactors.length > 0 ? contributingFactors : record.triggeredReasons,
        recommendedNextSteps:
          recommendedNextSteps.length > 0
            ? recommendedNextSteps
            : audience === 'student'
            ? record.ruleBasedStudentExplanation.recommendedNextSteps
            : record.ruleBasedCounselorExplanation.recommendedNextSteps,
        relevantResources:
          relevantResources.length > 0
            ? relevantResources
            : audience === 'student'
            ? record.ruleBasedStudentExplanation.relevantResources
            : record.ruleBasedCounselorExplanation.relevantResources,
        source: 'gemini',
        model: safeModel,
      },
    };
  } catch (err: unknown) {
    return {
      ok: false,
      errorMessage: extractSafeErrorMessage(
        err,
        'Could not reach the Gemini explanation endpoint. Showing verified rule-based analysis.'
      ),
    };
  }
}
