import { DEMO_STUDENT, SUPPORT_RESOURCES } from '../data/demoData';
import { SupportChatMessage, SupportChatSource } from '../types/wellbeing';
import { extractSafeErrorMessage, toSafeString, toSafeStringArray } from '../utils/safeText';

export interface SupportAssistantReplyResult {
  reply: string;
  suggestedActivities: string[];
  recommendedResources: string[];
  encourageCounselor: boolean;
  urgentSafetyFlag: boolean;
  source: SupportChatSource;
  model?: string;
  fallbackNotice?: string;
}

const CLIENT_URGENT_SAFETY_PATTERNS = [
  /\bkill myself\b/i,
  /\bend my life\b/i,
  /\bsuicid(e|al)\b/i,
  /\bself[- ]?harm\b/i,
  /\bhurt(ing)? myself\b/i,
  /\bwant to die\b/i,
  /\bdon'?t want to live\b/i,
  /\bno reason to live\b/i,
  /\bin immediate danger\b/i,
  /\boverdos(e|ing)\b/i,
];

export function detectUrgentSafetyConcern(text: string): boolean {
  return CLIENT_URGENT_SAFETY_PATTERNS.some((pattern) => pattern.test(text));
}

export function buildUrgentSafetyReply(): SupportAssistantReplyResult {
  return {
    reply:
      'Thank you for speaking up. It sounds like things feel really heavy right now, and your immediate safety comes first. Because I am an automated wellbeing support tool—not a therapist or emergency service—please connect directly with a real person right away: call or text 988 (Suicide & Crisis Lifeline), call 911 if you are in immediate danger, contact the 24/7 Campus Student Care Line at (555) 234-9900, or reach out to a trusted friend, family member, or residence advisor nearby.',
    suggestedActivities: [
      'Call or text 988 right now to connect immediately with a trained crisis counselor.',
      'Call or text the 24/7 Campus Student Care Line at (555) 234-9900 (or 911 in immediate danger).',
      'Let a trusted friend, family member, or nearby campus staff member know you need support right now.',
    ],
    recommendedResources: [
      'Emergency Services: Call 911 (immediate safety)',
      '988 Suicide & Crisis Lifeline: Call or text 988 (24/7, free, confidential)',
      '24/7 Student Care & Support Line: Call or text (555) 234-9900',
    ],
    encourageCounselor: true,
    urgentSafetyFlag: true,
    source: 'system',
  };
}

interface TopicRule {
  id: string;
  keywords: RegExp[];
  reply: string;
  suggestedActivities: string[];
  recommendedResources: string[];
  encourageCounselor: boolean;
}

const FALLBACK_TOPIC_RULES: TopicRule[] = [
  {
    id: 'exam_pressure',
    keywords: [/\bexam(s|ination)?\b/i, /\bfinals?\b/i, /\bmidterms?\b/i, /\btest anxiety\b/i, /\bquiz\b/i],
    reply:
      'Examination weeks can feel intense, and it is completely understandable to feel stretched when multiple assessments stack up. Rather than trying to revise everything at once, narrowing your focus to one small topic at a time and building in deliberate recovery pauses can make a noticeable difference. If test tension feels hard to carry alone, talking with an academic coach or campus counselor can give you practical support.',
    suggestedActivities: [
      'Try a 2-minute box breathing reset (inhale 4s, hold 4s, exhale 4s, hold 4s) before opening your notes.',
      'Use 25-minute focused study sprints followed by a 5-minute away-from-screen stretch break.',
      'Pick only your top 2 exam priorities for today so your study plan stays realistic.',
    ],
    recommendedResources: [
      'Academic Coaching & Exam Pacing — Commons Library, Room 114',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
    ],
    encourageCounselor: true,
  },
  {
    id: 'sleep',
    keywords: [/\bsleep\b/i, /\binsomnia\b/i, /\btired\b/i, /\bfatigue\b/i, /\bexhausted\b/i, /\bup late\b/i, /\bcan'?t rest\b/i],
    reply:
      'Disrupted sleep makes almost every part of university life—from concentration to mood—feel much heavier. Small, repeatable wind-down habits tend to work better than trying to force sleep after late-night studying. If poor sleep continues across several days, a campus counselor or wellness specialist can help you review gentle routine adjustments.',
    suggestedActivities: [
      'Set a 30-minute screen-dimming wind-down buffer before bed and jot tomorrow’s tasks onto paper so your mind does not hold them overnight.',
      'Try 4-7-8 breathing (inhale 4s, hold 7s, exhale slowly for 8s) for 4 gentle rounds when lying down.',
      'Aim for a consistent wake time and brief morning daylight—even a 10-minute walk across campus helps reset your rhythm.',
    ],
    recommendedResources: [
      'Peer Wellness & Mindfulness Circles — Student Union Atrium, Lounge B (Tue & Thu, 5:00 PM)',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
    ],
    encourageCounselor: true,
  },
  {
    id: 'time_management',
    keywords: [/\btime management\b/i, /\bprocrastinat/i, /\bdeadline/i, /\bschedule\b/i, /\bbehind\b/i, /\boverwhelmed by work\b/i, /\bplan(ning)?\b/i],
    reply:
      'When deadlines pile up, it is easy to get stuck between knowing you have a lot to do and feeling unsure where to begin. Breaking one assignment into the smallest 15-minute first step removes a lot of friction and restores momentum. University academic coaches are also available specifically to help map out realistic weekly plans without judgment.',
    suggestedActivities: [
      'Write a short "Must Do / Could Do / Wait" list with no more than 3 Must-Do tasks for today.',
      'Set a 15-minute timer to start just the outline or first problem—permission to stop after 15 minutes lowers resistance.',
      'Schedule at least one protected meal and movement break into your calendar like a class.',
    ],
    recommendedResources: [
      'Academic Coaching & Exam Pacing — Commons Library, Room 114',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
    ],
    encourageCounselor: false,
  },
  {
    id: 'loneliness',
    keywords: [/\blonely\b/i, /\bloneliness\b/i, /\bisolat/i, /\bdisconnected\b/i, /\bno friends\b/i, /\bhomesick/i, /\balone\b/i],
    reply:
      'Feeling lonely or disconnected on a busy campus is far more common than most people realize, especially during demanding terms or transitions. You do not need to force big social events—low-pressure spaces and small one-on-one touchpoints can help you feel grounded again. Reaching out to a trusted person back home or joining a drop-in peer circle can be a gentle first step.',
    suggestedActivities: [
      'Send a brief low-pressure message to one friend, classmate, or family member just to check in.',
      'Spend 30 minutes studying in a welcoming shared campus space (like the Student Union or library atrium) for gentle ambient connection.',
      'Consider dropping into a student-led Peer Wellness Circle where no prior sign-up or pressure to speak is required.',
    ],
    recommendedResources: [
      'Peer Wellness & Mindfulness Circles — Student Union Atrium, Lounge B (Tue & Thu, 5:00 PM)',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
    ],
    encourageCounselor: true,
  },
  {
    id: 'motivation',
    keywords: [/\bmotivat/i, /\bburnout\b/i, /\bburned out\b/i, /\bcan'?t focus\b/i, /\bdrained\b/i, /\bno energy\b/i, /\blost interest\b/i],
    reply:
      'Running low on motivation is often a sign of fatigue or sustained pressure rather than a personal failing. When energy is thin, shrinking expectations to one small achievable action—and taking a genuine guilt-free rest break—helps rebuild steadier momentum. If this drained feeling has lingered for a while, connecting with a counselor can help you unpack what is weighing on you.',
    suggestedActivities: [
      'Take a 10-minute step outside without headphones or notifications to let your attention reset.',
      'Choose one tiny "minimum viable step" (such as opening a document and writing 3 bullet points) to build gentle traction.',
      'Check basic fuel today: water, a nourishing meal, and a short conversation with someone you trust.',
    ],
    recommendedResources: [
      'Academic Coaching & Exam Pacing — Commons Library, Room 114',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
    ],
    encourageCounselor: true,
  },
  {
    id: 'campus_support',
    keywords: [/\bcounselor\b/i, /\btherapist\b/i, /\bsupport service/i, /\bhelp on campus\b/i, /\bappointment\b/i, /\btalk to someone\b/i, /\bresource/i],
    reply:
      'Reaching out for campus support is a positive, proactive step, and you have several confidential, no-cost options available as an enrolled student. You can request a voluntary counselor conversation directly from this page (only sharing what you choose to consent to), or contact the Campus Counseling & Wellness Center directly. For after-hours support, the 24/7 Student Care Line is always open.',
    suggestedActivities: [
      'Use the "Contact a Counselor" button on this page if you would like the Office of Student Care to reach out via Video Call, In-Person, or Secure Message.',
      'Save the 24/7 Student Care & Support Line number (555) 234-9900 in your phone for anytime support.',
      'Jot down 1 or 2 things you would like help with before your conversation so it feels easier to start.',
    ],
    recommendedResources: [
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
      '24/7 Student Care & Support Line — Call or text (555) 234-9900',
      'Academic Coaching & Exam Pacing — Commons Library, Room 114',
    ],
    encourageCounselor: true,
  },
  {
    id: 'academic_stress',
    keywords: [/\bstress/i, /\bacademic\b/i, /\bassignment/i, /\bgrades?\b/i, /\bclass(es)?\b/i, /\bcoursework\b/i, /\bstudy/i, /\bpressure\b/i],
    reply:
      'It sounds like coursework pressure has been building up, and carrying that much mental load can feel exhausting. Pausing for even a few minutes to settle your breathing and separate urgent tasks from everything else can help bring the stress level down a notch. Remember you do not have to navigate heavy academic weeks alone—both academic coaches and counselors are here to help.',
    suggestedActivities: [
      'Try the 5-4-3-2-1 grounding exercise (notice 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste) to calm racing thoughts.',
      'Step away from your desk for a 10-minute walk or stretch before tackling the next assignment block.',
      'Talk through your workload with a trusted friend, study partner, or an Academic Coach.',
    ],
    recommendedResources: [
      'Academic Coaching & Exam Pacing — Commons Library, Room 114',
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
    ],
    encourageCounselor: true,
  },
  {
    id: 'emotional_wellbeing',
    keywords: [/\bsad\b/i, /\banxious\b/i, /\banxiety\b/i, /\bworried\b/i, /\bdown\b/i, /\boverwhelmed\b/i, /\bheavy\b/i, /\bcry/i, /\bfeeling low\b/i, /\bupset\b/i],
    reply:
      'Thank you for sharing how you are feeling—it takes courage to put difficult emotions into words. Whatever you are carrying right now is valid, and you do not have to fix everything today. Taking one gentle grounding breath, checking in with someone you trust, or speaking confidentially with a university counselor can offer steady support.',
    suggestedActivities: [
      'Place both feet flat on the floor and take 5 slow breaths, making each exhale slightly longer than your inhale.',
      'Give yourself permission to pause non-urgent tasks for 20 minutes and do one calming activity (warm drink, music, or a short walk).',
      'Consider reaching out to a trusted friend, family member, or a campus counselor so you have human support beside you.',
    ],
    recommendedResources: [
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
      '24/7 Student Care & Support Line — Call or text (555) 234-9900',
      'Peer Wellness & Mindfulness Circles — Student Union Atrium, Lounge B',
    ],
    encourageCounselor: true,
  },
];

export function generateFallbackSupportReply(
  message: string,
  fallbackReason?: unknown
): SupportAssistantReplyResult {
  const safeMessage = toSafeString(message, '');
  const safeNotice =
    fallbackReason !== undefined && fallbackReason !== null
      ? extractSafeErrorMessage(
          fallbackReason,
          'Gemini AI is temporarily unavailable. Showing predefined guided wellbeing support.'
        )
      : undefined;

  if (detectUrgentSafetyConcern(safeMessage)) {
    return buildUrgentSafetyReply();
  }

  for (const rule of FALLBACK_TOPIC_RULES) {
    if (rule.keywords.some((pattern) => pattern.test(safeMessage))) {
      return {
        reply: rule.reply,
        suggestedActivities: rule.suggestedActivities,
        recommendedResources: rule.recommendedResources,
        encourageCounselor: rule.encourageCounselor,
        urgentSafetyFlag: false,
        source: 'fallback',
        fallbackNotice: safeNotice,
      };
    }
  }

  return {
    reply:
      'Thank you for checking in and sharing what is on your mind. Taking a moment to pause and notice how you are doing is a meaningful habit in itself. If you would like, tell me a bit more about whether academic stress, exams, sleep, time management, or feeling disconnected is affecting you most today—or you can explore campus counseling support anytime.',
    suggestedActivities: [
      'Take 60 seconds for 4 slow, deep breaths with relaxed shoulders.',
      'Step away from screens for a brief 5-minute water or stretch break.',
      'Log a quick Wellbeing Check-in so you can track how your stress and sleep shift across the week.',
    ],
    recommendedResources: [
      'Campus Counseling & Wellness Center — Alder Hall, Suite 210 · (555) 234-8100',
      'Academic Coaching & Exam Pacing — Commons Library, Room 114',
      'Peer Wellness & Mindfulness Circles — Student Union Atrium, Lounge B',
    ],
    encourageCounselor: false,
    urgentSafetyFlag: false,
    source: 'fallback',
    fallbackNotice: safeNotice,
  };
}

/**
 * Sends a student chat message to the server-side Gemini AI Support Assistant endpoint.
 * If the API is unconfigured or unreachable, transparently falls back to the predefined
 * guided wellbeing assistant—never pretending fallback responses were generated by AI.
 */
export async function sendSupportAssistantMessage(params: {
  message: string;
  history: SupportChatMessage[];
  studentFirstName?: string;
}): Promise<SupportAssistantReplyResult> {
  const { message, history, studentFirstName } = params;

  // Deterministic client-side safety guard fires immediately before any network call
  if (detectUrgentSafetyConcern(message)) {
    return buildUrgentSafetyReply();
  }

  try {
    const response = await fetch('/api/support-assistant/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        message,
        studentFirstName: studentFirstName || DEMO_STUDENT.firstName,
        history: history.slice(-10).map((msg) => ({
          sender: msg.sender,
          text: msg.text,
        })),
        availableResources: SUPPORT_RESOURCES.map(
          (res) => `${res.title} (${res.locationOrContact})`
        ),
      }),
    });

    const rawBody = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      const json: unknown = rawBody ? JSON.parse(rawBody) : null;
      if (json && typeof json === 'object' && !Array.isArray(json)) {
        parsed = json as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }

    const safeReply = parsed ? toSafeString(parsed.reply, '').trim() : '';

    if (!response.ok || !parsed || !safeReply) {
      const defaultNotice =
        response.status === 404
          ? 'API endpoint /api/support-assistant/chat returned 404 (Not Found). Verify that the Vercel serverless function is deployed.'
          : !response.ok
          ? `Gemini AI endpoint returned HTTP ${response.status}. Showing predefined guided wellbeing support.`
          : 'Gemini AI returned an unexpected response format. Showing predefined guided wellbeing support.';
      const extractedError = parsed
        ? extractSafeErrorMessage(parsed, defaultNotice)
        : defaultNotice;

      const finalNotice =
        response.status === 404 && !extractedError.includes('404')
          ? `HTTP 404 on /api/support-assistant/chat: ${extractedError}`
          : extractedError;

      return generateFallbackSupportReply(message, finalNotice);
    }

    const safeModel = toSafeString(parsed.model, 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite';

    return {
      reply: safeReply,
      suggestedActivities: toSafeStringArray(parsed.suggestedActivities),
      recommendedResources: toSafeStringArray(parsed.recommendedResources),
      encourageCounselor: Boolean(parsed.encourageCounselor),
      urgentSafetyFlag: Boolean(parsed.urgentSafetyFlag),
      source: parsed.source === 'system' ? 'system' : 'gemini',
      model: safeModel,
    };
  } catch (err: unknown) {
    return generateFallbackSupportReply(
      message,
      extractSafeErrorMessage(
        err,
        'Could not reach the Gemini AI endpoint. Showing predefined guided wellbeing support.'
      )
    );
  }
}
