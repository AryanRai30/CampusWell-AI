import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CloudMoon,
  CloudRain,
  Frown,
  HeartHandshake,
  Lock,
  Meh,
  Moon,
  MoonStar,
  ShieldCheck,
  Smile,
  SmilePlus,
  Sun,
} from 'lucide-react';
import {
  calculatePhase2WellbeingScore,
  MOOD_TO_SCORE,
  SLEEP_QUALITY_TO_HOURS,
} from '../services/wellbeingStore';
import {
  CheckInEntry,
  ContactChannelOption,
  MoodOption,
  SleepQualityOption,
} from '../types/wellbeing';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface WellbeingCheckInPageProps {
  submittedCheckIns: CheckInEntry[];
  onSubmitCheckIn: (entry: CheckInEntry) => void;
  onGoToDashboard: (focusHistory?: boolean) => void;
}

const MOOD_OPTIONS: {
  value: MoodOption;
  description: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { value: 'Very Happy', description: 'Upbeat & energized', Icon: SmilePlus },
  { value: 'Good', description: 'Steady & positive', Icon: Smile },
  { value: 'Neutral', description: 'Okay or mixed', Icon: Meh },
  { value: 'Stressed', description: 'Tense or stretched', Icon: Frown },
  { value: 'Very Low', description: 'Drained or heavy', Icon: CloudRain },
];

const SLEEP_OPTIONS: {
  value: SleepQualityOption;
  hint: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { value: 'Excellent', hint: 'Restful, 8+ hrs', Icon: Sun },
  { value: 'Good', hint: 'Mostly rested, 7+ hrs', Icon: MoonStar },
  { value: 'Average', hint: 'Light or uneven, ~6 hrs', Icon: CloudMoon },
  { value: 'Poor', hint: 'Disrupted or < 5.5 hrs', Icon: Moon },
];

function getStressDescriptor(level: number): { label: string; textClass: string } {
  if (level <= 3) return { label: 'Low Stress', textClass: 'text-teal-700' };
  if (level <= 6) return { label: 'Moderate Stress', textClass: 'text-[#0369A1]' };
  if (level <= 8) return { label: 'Elevated Stress', textClass: 'text-amber-700' };
  return { label: 'High Stress', textClass: 'text-red-700' };
}

export const WellbeingCheckInPage: React.FC<WellbeingCheckInPageProps> = ({
  submittedCheckIns,
  onSubmitCheckIn,
  onGoToDashboard,
}) => {
  const [selectedMood, setSelectedMood] = useState<MoodOption | null>(null);
  const [stressLevel, setStressLevel] = useState<number>(4);
  const [sleepQuality, setSleepQuality] = useState<SleepQualityOption | null>(null);
  const [note, setNote] = useState('');
  const [requestedSupport, setRequestedSupport] = useState(false);
  const [sharePriorHistory, setSharePriorHistory] = useState(true);
  const [preferredChannel, setPreferredChannel] = useState<ContactChannelOption>('Video Call');

  const [errors, setErrors] = useState<{ mood?: string; sleepQuality?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedEntry, setConfirmedEntry] = useState<CheckInEntry | null>(null);

  // Synchronous ref guard prevents rapid double-click duplicate submissions
  const submitLockRef = useRef(false);

  const stressDescriptor = getStressDescriptor(stressLevel);

  const resetForm = () => {
    setSelectedMood(null);
    setStressLevel(4);
    setSleepQuality(null);
    setNote('');
    setRequestedSupport(false);
    setSharePriorHistory(true);
    setPreferredChannel('Video Call');
    setErrors({});
    setConfirmedEntry(null);
    submitLockRef.current = false;
    setIsSubmitting(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (submitLockRef.current || isSubmitting) return;

    const nextErrors: { mood?: string; sleepQuality?: string } = {};
    if (!selectedMood) {
      nextErrors.mood = 'Please select the mood that best describes how you feel today.';
    }
    if (!sleepQuality) {
      nextErrors.sleepQuality = 'Please select your recent sleep quality.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setErrors({});

    const moodVal = selectedMood!;
    const sleepVal = sleepQuality!;

    const now = new Date();
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const isoDate = `${year}-${month}-${day}`;
    const label = `${monthNames[now.getMonth()]} ${day}`;
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const { score, status } = calculatePhase2WellbeingScore({
      moodLabel: moodVal,
      stress: stressLevel,
      sleepQuality: sleepVal,
    });

    // Consent is strictly determined by the student's explicit choice on this check-in
    const hasConsentForCounselor = requestedSupport;

    const newEntry: CheckInEntry = {
      id: `chk-user-${now.getTime()}`,
      date: isoDate,
      label,
      time,
      submittedAtIso: now.toISOString(),
      wellbeingScore: score,
      mood: MOOD_TO_SCORE[moodVal],
      moodLabel: moodVal,
      stress: stressLevel,
      sleepQuality: sleepVal,
      sleepHours: SLEEP_QUALITY_TO_HOURS[sleepVal],
      energy: sleepVal === 'Excellent' ? 5 : sleepVal === 'Good' ? 4 : sleepVal === 'Average' ? 3 : 2,
      academicLoad: stressLevel >= 8 ? 'Overwhelming' : stressLevel >= 5 ? 'Busy' : 'Manageable',
      socialConnection: moodVal === 'Very Low' ? 'Somewhat Isolated' : 'Connected',
      primaryTag:
        requestedSupport
          ? 'Counselor Support Requested'
          : stressLevel >= 8
          ? 'Elevated Stress'
          : sleepVal === 'Poor'
          ? 'Sleep Recovery'
          : 'Voluntary Check-in',
      note: note.trim(),
      requestedSupport,
      preferredChannel: requestedSupport ? preferredChannel : undefined,
      counselorConsent: hasConsentForCounselor,
      sharePriorHistoryConsent: hasConsentForCounselor ? sharePriorHistory : false,
      status,
      isSample: false,
    };

    // Short settling transition prevents accidental rapid repeat clicks
    window.setTimeout(() => {
      onSubmitCheckIn(newEntry);
      setConfirmedEntry(newEntry);
      setIsSubmitting(false);
    }, 260);
  };

  if (confirmedEntry) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card padding="lg" className="space-y-6">
          <div className="text-center space-y-3">
            <div className="h-12 w-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-950">
              Wellbeing check-in saved
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Thank you for taking a moment to reflect. Your response was saved on{' '}
              <span className="font-mono text-slate-800 tabular-nums">
                {confirmedEntry.date}
              </span>{' '}
              at{' '}
              <span className="font-mono text-slate-800 tabular-nums">
                {confirmedEntry.time}
              </span>{' '}
              and analyzed for your personal wellbeing indicator.
            </p>
          </div>

          {/* Saved Submission Summary */}
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-5">
            <p className="text-xs font-medium text-teal-700 mb-3">
              Submitted Response Summary ·{' '}
              {confirmedEntry.requestedSupport
                ? 'Shared with Authorized Counselors (Consent Granted)'
                : 'Private to Your Student Portal Only'}
            </p>
            <dl className="divide-y divide-slate-200/80 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Mood</dt>
                <dd className="font-semibold text-slate-900">{confirmedEntry.moodLabel}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Stress Level</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {confirmedEntry.stress} / 10
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Sleep Quality</dt>
                <dd className="font-semibold text-slate-900">{confirmedEntry.sleepQuality}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Counselor Sharing Consent</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {confirmedEntry.requestedSupport
                    ? `Yes — counselor support requested (${confirmedEntry.preferredChannel ?? 'Video Call'})`
                    : "No — kept private (not shared with counselors)"}
                </dd>
              </div>
              {confirmedEntry.note && (
                <div className="pt-3">
                  <dt className="text-xs font-medium text-slate-500 mb-1">Additional Information</dt>
                  <dd className="text-sm text-slate-700 leading-relaxed">
                    “{confirmedEntry.note}”
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {confirmedEntry.requestedSupport ? (
            <div className="p-4 rounded-xl bg-sky-50/80 border border-sky-200/80 flex items-start gap-3">
              <HeartHandshake className="h-5 w-5 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900 mb-0.5">
                  Counselor outreach request logged with your consent
                </p>
                <p>
                  Authorized campus counselors can now review your case{' '}
                  {confirmedEntry.sharePriorHistoryConsent
                    ? 'along with your recent check-in history'
                    : 'for this check-in'}{' '}
                  and coordinate follow-up support. If you need immediate support right now, call
                  or text the 24/7 Student Care Line at{' '}
                  <span className="font-mono font-medium">(555) 234-9900</span>.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 flex items-start gap-3">
              <Lock className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-900 mb-0.5">
                  Kept private to your Student Dashboard
                </p>
                <p>
                  No identifiable details from this check-in were sent to the Counselor Dashboard
                  or Recent Early Warning Alerts. You can still view your personal Green, Yellow,
                  or Red indicator on your dashboard and request counselor support later if you change your mind.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button variant="primary" onClick={() => onGoToDashboard(false)}>
              <span>View My Dashboard & Indicator</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button variant="secondary" onClick={() => onGoToDashboard(true)}>
              View Wellbeing History
            </Button>
            <Button variant="ghost" onClick={resetForm}>
              New Check-in
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-medium text-teal-700 mb-1">
          Voluntary Student Check-in · Private & Consent-Based
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
          Wellbeing Check-in
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Take a quiet moment to check in with yourself. Your check-in updates your private
          wellbeing indicator immediately—and is shared with counselors only if you give consent below.
        </p>
      </div>

      {/* Privacy & Voluntary Use Notice */}
      <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-start gap-3.5">
        <Lock className="h-4 w-4 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-xs text-slate-600 leading-relaxed space-y-1">
          <p className="font-semibold text-slate-900">
            Consent-based privacy & how your check-in is used
          </p>
          <p>
            If you select “No, I don’t need a counselor,” your check-in stays private to your own
            dashboard and history—no identifiable details are sent to counselors, and only
            anonymized totals are used for campus analytics. CampusWell AI is a wellbeing support
            tool and does not diagnose mental-health conditions.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Card className="space-y-7">
          {/* A. Mood */}
          <fieldset>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <legend className="text-sm font-semibold text-slate-950">
                1. How would you describe your mood today?{' '}
                <span className="text-red-700" aria-hidden="true">*</span>
              </legend>
              <span className="text-xs text-slate-500">Select one option</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {MOOD_OPTIONS.map(({ value, description, Icon }) => {
                const isSelected = selectedMood === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedMood(value);
                      setErrors((prev) => ({ ...prev, mood: undefined }));
                    }}
                    className={`flex flex-col items-center justify-center text-center p-4 rounded-xl border transition-colors duration-150 cursor-pointer min-h-[104px] ${
                      isSelected
                        ? 'bg-sky-50 border-[#0369A1] text-[#0369A1] ring-1 ring-[#0369A1]'
                        : 'bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <Icon
                      className={`h-6 w-6 mb-2 ${
                        isSelected ? 'text-[#0369A1]' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold leading-tight">{value}</span>
                    <span
                      className={`text-[11px] mt-1 leading-tight ${
                        isSelected ? 'text-sky-800' : 'text-slate-500'
                      }`}
                    >
                      {description}
                    </span>
                  </button>
                );
              })}
            </div>

            {errors.mood && (
              <p
                role="alert"
                className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.mood}</span>
              </p>
            )}
          </fieldset>

          {/* B. Stress Level (1–10 Slider) */}
          <div className="pt-6 border-t border-slate-200/80">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <label htmlFor="stress-level-slider" className="text-sm font-semibold text-slate-950">
                2. Current Stress Level{' '}
                <span className="text-red-700" aria-hidden="true">*</span>
              </label>
              <div className="flex items-center gap-2 text-xs">
                <span className={`font-semibold ${stressDescriptor.textClass}`}>
                  {stressDescriptor.label}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono text-sm font-semibold text-slate-950 tabular-nums">
                  {stressLevel} / 10
                </span>
              </div>
            </div>

            <div className="px-1">
              <input
                id="stress-level-slider"
                type="range"
                min={1}
                max={10}
                step={1}
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                aria-valuemin={1}
                aria-valuemax={10}
                aria-valuenow={stressLevel}
                aria-valuetext={`${stressLevel} out of 10, ${stressDescriptor.label}`}
                className="w-full h-2 rounded-lg accent-[#0369A1] cursor-pointer"
              />
              <div className="grid grid-cols-10 gap-1 mt-2.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setStressLevel(num)}
                    className={`h-8 rounded-md font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                      stressLevel === num
                        ? 'bg-[#0369A1] text-white font-semibold'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5">
                <span>1 — Calm & manageable</span>
                <span>5 — Moderate load</span>
                <span>10 — Overwhelmed</span>
              </div>
            </div>
          </div>

          {/* C. Sleep Quality */}
          <fieldset className="pt-6 border-t border-slate-200/80">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <legend className="text-sm font-semibold text-slate-950">
                3. How has your sleep quality been recently?{' '}
                <span className="text-red-700" aria-hidden="true">*</span>
              </legend>
              <span className="text-xs text-slate-500">Select one option</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SLEEP_OPTIONS.map(({ value, hint, Icon }) => {
                const isSelected = sleepQuality === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSleepQuality(value);
                      setErrors((prev) => ({ ...prev, sleepQuality: undefined }));
                    }}
                    className={`flex items-start gap-3 text-left p-4 rounded-xl border transition-colors duration-150 cursor-pointer min-h-[76px] ${
                      isSelected
                        ? 'bg-teal-50/70 border-teal-700 text-teal-900 ring-1 ring-teal-700'
                        : 'bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 mt-0.5 shrink-0 ${
                        isSelected ? 'text-teal-700' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold">{value}</span>
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          isSelected ? 'text-teal-800' : 'text-slate-500'
                        }`}
                      >
                        {hint}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {errors.sleepQuality && (
              <p
                role="alert"
                className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.sleepQuality}</span>
              </p>
            )}
          </fieldset>

          {/* D. Additional Information */}
          <div className="pt-6 border-t border-slate-200/80">
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label htmlFor="additional-info" className="text-sm font-semibold text-slate-950">
                4. Additional Information{' '}
                <span className="font-normal text-slate-500">(Optional)</span>
              </label>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {note.length} / 600
              </span>
            </div>
            <textarea
              id="additional-info"
              rows={4}
              maxLength={600}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe how you are feeling, what has been on your mind, or anything affecting your week..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none resize-y"
            />
          </div>

          {/* E. Consent-Based Counselor Support Choice */}
          <fieldset className="pt-6 border-t border-slate-200/80 space-y-4">
            <legend className="text-sm font-semibold text-slate-950 mb-1">
              5. Would you like to share this check-in with a campus counselor?
            </legend>
            <p className="text-xs text-slate-500">
              You control whether identifiable details are shared with the counseling team.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={!requestedSupport}
                onClick={() => setRequestedSupport(false)}
                className={`flex items-start gap-3 text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  !requestedSupport
                    ? 'bg-teal-50/70 border-teal-700 ring-1 ring-teal-700'
                    : 'bg-white border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <Lock
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    !requestedSupport ? 'text-teal-700' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <span className="block text-sm font-semibold text-slate-950">
                    No, I don't need a counselor
                  </span>
                  <span className="block text-xs text-slate-600 leading-relaxed">
                    Keep this check-in private to my own dashboard and history. Do not send
                    identifiable details to counselors.
                  </span>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={requestedSupport}
                onClick={() => setRequestedSupport(true)}
                className={`flex items-start gap-3 text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  requestedSupport
                    ? 'bg-sky-50/80 border-[#0369A1] ring-1 ring-[#0369A1]'
                    : 'bg-white border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <HeartHandshake
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    requestedSupport ? 'text-[#0369A1]' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <span className="block text-sm font-semibold text-slate-950">
                    Yes, I would like counselor support
                  </span>
                  <span className="block text-xs text-slate-600 leading-relaxed">
                    Share relevant check-in details with authorized counselors so they can review
                    my case and arrange follow-up support.
                  </span>
                </div>
              </button>
            </div>

            {requestedSupport && (
              <div className="p-4 rounded-xl bg-sky-50/50 border border-sky-200/80 space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700">
                    Preferred way for a counselor to contact you
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-white border border-slate-200/80 rounded-lg max-w-md">
                    {(['Video Call', 'In-Person', 'Secure Message'] as const).map((channel) => (
                      <button
                        key={channel}
                        type="button"
                        onClick={() => setPreferredChannel(channel)}
                        className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          preferredChannel === channel
                            ? 'bg-[#0369A1] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {channel}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sharePriorHistory}
                    onChange={(e) => setSharePriorHistory(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    <strong className="font-semibold text-slate-900">
                      Also share my previous check-in history for context
                    </strong>{' '}
                    — helps your counselor understand recent stress, mood, and sleep trends.
                  </span>
                </label>
              </div>
            )}
          </fieldset>

          {/* Submit Footer */}
          <div className="pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>
                {requestedSupport
                  ? 'Consent granted: relevant check-in details will be shared with authorized counselors'
                  : 'Private mode: saved only to your personal history · anonymized totals only'}
              </span>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              <Button variant="ghost" onClick={() => onGoToDashboard(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving Check-in...' : 'Submit Check-in'}
              </Button>
            </div>
          </div>
        </Card>
      </form>

      {/* Quick View of Student's Actual Submitted Responses */}
      {submittedCheckIns.length > 0 && (
        <Card padding="none">
          <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-950">
                Your Recent Submitted Responses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Actual check-ins submitted by you (persisted across page refreshes)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGoToDashboard(true)}
              className="text-xs font-semibold text-[#0369A1] hover:text-[#075985] cursor-pointer whitespace-nowrap"
            >
              Open Full History →
            </button>
          </div>
          <ul className="divide-y divide-slate-200/80">
            {submittedCheckIns
              .slice()
              .reverse()
              .slice(0, 3)
              .map((entry) => (
                <li
                  key={entry.id}
                  className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600">
                    <span className="font-mono text-slate-900 font-medium tabular-nums">
                      {entry.date} · {entry.time}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-900">{entry.moodLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Stress {entry.stress}/10</span>
                    <span aria-hidden="true">·</span>
                    <span>Sleep: {entry.sleepQuality}</span>
                  </div>
                  <span className="text-teal-700 font-medium">
                    {entry.requestedSupport ? 'Counselor Requested' : 'Submitted by you'}
                  </span>
                </li>
              ))}
          </ul>
        </Card>
      )}
    </div>
  );
};
