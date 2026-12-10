import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import { NavPageId, UserRole } from '../../types/wellbeing';
import { Button } from '../ui/Button';

export interface DemoStepConfig {
  stepNumber: number;
  label: string;
  cue: string;
  role: UserRole;
  page: NavPageId;
  openLogin?: boolean;
}

export const DEMO_WORKFLOW_STEPS: DemoStepConfig[] = [
  {
    stepNumber: 1,
    label: '1. Student Login',
    cue: 'Show student login or registration using fictional demo profile Maya Lin (CW-2048).',
    role: 'student',
    page: 'dashboard',
    openLogin: true,
  },
  {
    stepNumber: 2,
    label: '2. Check-in Form',
    cue: 'Select Mood, Stress (1–10), Sleep Quality, optional reflection note, and consent choice.',
    role: 'student',
    page: 'checkin',
  },
  {
    stepNumber: 3,
    label: '3. Warning Analysis',
    cue: 'Show how multi-check-in rules and Gemini AI explain Green, Yellow, and Red classifications.',
    role: 'student',
    page: 'early-warning',
  },
  {
    stepNumber: 4,
    label: '4. Student Indicator',
    cue: 'Inspect Maya’s personal Green/Yellow/Red indicator, stress chart, and saved history.',
    role: 'student',
    page: 'dashboard',
  },
  {
    stepNumber: 5,
    label: '5. Counselor Consent',
    cue: 'Submit a check-in selecting "Yes, I would like counselor support" or click Request Support.',
    role: 'student',
    page: 'checkin',
  },
  {
    stepNumber: 6,
    label: '6. Counselor Review',
    cue: 'Review consent-shared Green, Yellow, and Red cases as fictional counselor Dr. Hannah Brooks.',
    role: 'counselor',
    page: 'counselor',
  },
  {
    stepNumber: 7,
    label: '7. Schedule Session',
    cue: 'Click "Schedule Appointment" or "Log Follow-up" on any consented student case.',
    role: 'counselor',
    page: 'counselor',
  },
  {
    stepNumber: 8,
    label: '8. AI Assistant',
    cue: 'Explore the sample conversation or send a live message to verify Gemini AI context.',
    role: 'student',
    page: 'ai-assistant',
  },
];

interface DemoWalkthroughBannerProps {
  currentStep: number;
  onSelectStep: (step: DemoStepConfig) => void;
  onResetSandbox: () => void;
  onExitDemoMode: () => void;
}

export const DemoWalkthroughBanner: React.FC<DemoWalkthroughBannerProps> = ({
  currentStep,
  onSelectStep,
  onResetSandbox,
  onExitDemoMode,
}) => {
  const [expanded, setExpanded] = useState(true);
  const activeStep =
    DEMO_WORKFLOW_STEPS.find((s) => s.stepNumber === currentStep) ?? DEMO_WORKFLOW_STEPS[0];

  return (
    <section
      aria-label="Presentation Demonstration Mode"
      className="mb-6 rounded-xl border border-sky-200 bg-sky-50/70 px-4 sm:px-5 py-3.5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <Presentation className="h-4 w-4 text-[#0369A1] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-950">
              Presentation Demonstration Mode · Fictional Sample Dataset
            </p>
            <p className="text-xs text-slate-600">
              Your own saved records in browser storage are untouched and will return when you exit.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-white/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{expanded ? 'Hide Steps' : 'Show 8 Steps'}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <Button variant="secondary" size="sm" onClick={onResetSandbox}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Sandbox</span>
          </Button>
          <Button variant="primary" size="sm" onClick={onExitDemoMode}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit Demo</span>
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="pt-2.5 border-t border-sky-200/80 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {DEMO_WORKFLOW_STEPS.map((step) => {
              const isCurrent = step.stepNumber === currentStep;
              return (
                <button
                  key={step.stepNumber}
                  type="button"
                  onClick={() => onSelectStep(step)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isCurrent
                      ? 'bg-[#0369A1] text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200/90 hover:border-[#0284C7] hover:text-[#0369A1]'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-700">
            <strong className="font-semibold text-slate-900">
              Step {activeStep.stepNumber} guide:
            </strong>{' '}
            {activeStep.cue}
          </p>
        </div>
      )}
    </section>
  );
};
