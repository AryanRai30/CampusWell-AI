import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  HeartHandshake,
  Lock,
  Presentation,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { DEMO_HERO_IMAGE, DEMO_SUPPORT_IMAGE } from '../data/demoData';
import { UserRole } from '../types/wellbeing';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { SafeImage } from '../components/ui/SafeImage';

interface LandingPageProps {
  onGetStarted: () => void;
  onOpenLogin: () => void;
  onQuickEnterRole: (role: UserRole) => void;
  onOpenProjectOverview: () => void;
  onLaunchDemoMode: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onOpenLogin,
  onQuickEnterRole,
  onOpenProjectOverview,
  onLaunchDemoMode,
}) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#overview" className="focus-visible:rounded-md">
            <Logo size="md" />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#portals"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Portals
            </a>
            <a
              href="#privacy"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </a>
            <button
              type="button"
              onClick={onOpenProjectOverview}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Project Info
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <Button variant="primary" size="sm" onClick={onGetStarted}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section id="overview" className="pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-teal-700 mb-4">
                  Track 02 · Student Wellbeing Early Warning System
                </p>

                <h1
                  className="font-display font-bold tracking-tight text-slate-950 headline-balance leading-[1.1] mb-5"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                >
                  Detect Early. Understand Better. Support Sooner.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[54ch] mb-8">
                  CampusWell AI helps universities notice emerging student wellbeing strain
                  through brief, voluntary check-ins and early warning indicators—connecting
                  students with campus care teams before everyday pressure escalates.
                </p>

                <div className="flex flex-wrap items-center gap-3 mb-8">
                  <Button variant="primary" size="lg" onClick={onGetStarted}>
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button variant="secondary" size="lg" onClick={onOpenLogin}>
                    Log In / Register
                  </Button>
                  <Button variant="ghost" size="lg" onClick={onLaunchDemoMode}>
                    <Presentation className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Presentation Demo</span>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 pt-5 border-t border-slate-200/80">
                  <span>Voluntary student check-ins</span>
                  <span aria-hidden="true">·</span>
                  <span>Human-led counseling workflows</span>
                  <span aria-hidden="true">·</span>
                  <span>Privacy-first campus architecture</span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[300px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-100">
                  <SafeImage
                    src={DEMO_HERO_IMAGE}
                    alt="Sunlit university student commons with students studying calmly in an open glass atrium"
                    fallbackTitle="CampusWell AI — University Student Commons"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-6 pt-16">
                    <p className="text-sm font-medium text-white">
                      Built for university student affairs and counseling teams
                    </p>
                    <p className="text-xs text-slate-200 mt-1">
                      Turning voluntary reflections into timely, compassionate campus outreach.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Institutional Impact Strip below hero split */}
            <div className="mt-12 bg-white rounded-xl border border-slate-200/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
              <div className="p-6">
                <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  2 min
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">
                  Voluntary check-in duration
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Low-friction reflection across mood, sleep, and academic load
                </p>
              </div>
              <div className="p-6">
                <p className="font-mono text-2xl font-semibold text-[#0369A1] tabular-nums">
                  78.4%
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">
                  Active campus participation
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Modeled semester check-in rate in demo cohort
                </p>
              </div>
              <div className="p-6">
                <p className="font-mono text-2xl font-semibold text-teal-700 tabular-nums">
                  &lt; 4 hrs
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">
                  Support request triage target
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Direct counselor routing when students ask for outreach
                </p>
              </div>
              <div className="p-6">
                <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  100%
                </p>
                <p className="text-sm font-medium text-slate-800 mt-1">
                  Consent-driven visibility
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Students control check-in cadence and counselor sharing
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities — Asymmetric Editorial Bento */}
        <section id="capabilities" className="py-16 lg:py-22 bg-white border-y border-slate-200/80">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-teal-700 mb-2">Platform Capabilities</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 headline-balance">
                A calm, structured path from daily reflection to timely care
              </h2>
              <p className="text-base text-slate-600 mt-3 leading-relaxed">
                CampusWell AI connects three complementary pillars so students feel supported
                and campus counselors can prioritize outreach without guesswork.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 01. Wellbeing Check-ins */}
              <div className="lg:col-span-7 bg-[#F8FAFC] rounded-xl border border-slate-200/90 p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <span className="font-mono text-xs font-medium text-[#0369A1]">
                      01. Voluntary Check-ins
                    </span>
                    <ClipboardCheck className="h-5 w-5 text-[#0369A1]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-slate-950 mb-2.5">
                    Simple, stigma-free student check-ins
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-[58ch]">
                    Students log brief reflections on mood, stress load, sleep hours, energy,
                    and sense of belonging. Each entry gives immediate personal trend visibility
                    and an optional one-click request for campus support.
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Mood', detail: '1–5 reflection' },
                    { label: 'Stress Load', detail: 'Academic & personal' },
                    { label: 'Sleep Quality', detail: 'Hours & recovery' },
                    { label: 'Connection', detail: 'Campus belonging' },
                  ].map((dim) => (
                    <div key={dim.label}>
                      <p className="text-sm font-semibold text-slate-900">{dim.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{dim.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 02. Early Warning Indicators */}
              <div className="lg:col-span-5 bg-[#F8FAFC] rounded-xl border border-slate-200/90 p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <span className="font-mono text-xs font-medium text-teal-700">
                      02. Early Warning
                    </span>
                    <ShieldAlert className="h-5 w-5 text-teal-700" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-slate-950 mb-2.5">
                    Pattern-based early warning indicators
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Instead of relying on single isolated days, CampusWell AI is designed to
                    identify multi-week shifts—such as sustained sleep drops, consecutive high-stress
                    check-ins, or sudden isolation—so care teams can reach out gently and early.
                  </p>
                </div>

                <div className="mt-8 pt-5 border-t border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Sustained stress trend</span>
                    <span className="font-medium text-amber-700">Moderate Watch</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Direct support request</span>
                    <span className="font-medium text-[#0369A1]">Priority Triage</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Balanced check-in streak</span>
                    <span className="font-medium text-teal-700">Steady Range</span>
                  </div>
                </div>
              </div>

              {/* 03. Timely Support */}
              <div className="lg:col-span-12 bg-[#F8FAFC] rounded-xl border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 min-h-[240px]">
                  <SafeImage
                    src={DEMO_SUPPORT_IMAGE}
                    alt="Quiet, sunlit university counseling and wellness lounge with calm seating"
                    fallbackTitle="Campus Support & Wellness Lounge"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-7 p-7 lg:p-9 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="font-mono text-xs font-medium text-[#0369A1]">
                      03. Timely Support
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500">Human-in-the-loop care</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-slate-950 mb-3">
                    Right resource, right counselor, sooner in the semester
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6 max-w-[60ch]">
                    When a student asks for help or shows sustained strain, CampusWell AI surfaces
                    relevant campus resources—from academic coaching and peer wellness circles to
                    same-week counseling triage—while keeping counselors clearly informed.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="teal" onClick={() => onQuickEnterRole('counselor')}>
                      <Users className="h-4 w-4" aria-hidden="true" />
                      <span>Preview Counselor Dashboard</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dual Workspace Portals */}
        <section id="portals" className="py-16 lg:py-22">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-medium text-[#0369A1] mb-2">Role-Specific Dashboards</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 headline-balance">
                Purpose-built experiences for students and campus counselors
              </h2>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
              <div className="p-7 sm:p-9 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#0369A1] mb-2">For Enrolled Students</p>
                  <h3 className="font-display text-xl font-semibold text-slate-950 mb-3">
                    Student Wellbeing Dashboard
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Track personal wellbeing trends over the semester, complete 2-minute voluntary
                    check-ins, and browse confidential campus support resources in one calm workspace.
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 mb-8">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Personal wellbeing summary and recent trend visualization</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Quick voluntary check-in with optional counselor outreach toggle</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Direct directory of counseling, coaching, and 24/7 care lines</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <Button variant="primary" onClick={() => onQuickEnterRole('student')}>
                    <span>Open Student Dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <div className="p-7 sm:p-9 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-teal-700 mb-2">For Student Affairs & Care Teams</p>
                  <h3 className="font-display text-xl font-semibold text-slate-950 mb-3">
                    Counselor Care Dashboard
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Monitor anonymized campus wellbeing patterns, triage direct student support
                    requests, and coordinate timely follow-ups with clear priority indicators.
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 mb-8">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Overview of total check-ins, support requests, and follow-up queues</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Filterable early warning alerts with case review actions</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#0369A1] mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Campus-wide wellbeing distributions and top reported stressors</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <Button variant="teal" onClick={() => onQuickEnterRole('counselor')}>
                    <span>Open Counselor Dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Trust Band */}
        <section id="privacy" className="py-14 bg-white border-t border-slate-200/80">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <Lock className="h-5 w-5 text-[#0369A1] mb-3" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  Voluntary & Transparent
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every check-in is initiated by the student. Students see their own data clearly
                  and decide when to share indicators with campus support teams.
                </p>
              </div>
              <div>
                <HeartHandshake className="h-5 w-5 text-teal-700 mb-3" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  Supportive, Never Punitive
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Wellbeing check-ins are kept strictly separate from academic grading or
                  disciplinary records—used solely to connect students with care.
                </p>
              </div>
              <div>
                <ShieldAlert className="h-5 w-5 text-[#0369A1] mb-3" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  Explainable AI & Safety Guardrails
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Transparent early warning rules, Gemini-powered wellbeing support, and
                  immediate crisis resources work together without making clinical diagnoses.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#F8FAFC] border-t border-slate-200/80 py-10">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <Logo size="sm" />
            <p className="text-xs text-slate-500">
              Track 02 – AI-Powered Student Wellbeing Early Warning System
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={onOpenProjectOverview}
              className="hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Project Overview
            </button>
            <button
              type="button"
              onClick={onLaunchDemoMode}
              className="hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Presentation Demo
            </button>
            <button
              type="button"
              onClick={() => onQuickEnterRole('student')}
              className="hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Student Dashboard
            </button>
            <button
              type="button"
              onClick={() => onQuickEnterRole('counselor')}
              className="hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Counselor Dashboard
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign In / Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
