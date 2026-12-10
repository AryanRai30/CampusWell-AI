import React, { useState } from 'react';
import { Check, Presentation, RotateCcw } from 'lucide-react';
import { StudentConsentState } from '../services/wellbeingStore';
import { AppSettingsState } from '../types/wellbeing';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface SettingsPageProps {
  settings: AppSettingsState;
  studentConsent: StudentConsentState;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onUpdateSettings: (partial: Partial<AppSettingsState>) => void;
  onUpdateStudentConsent: (partial: Partial<StudentConsentState>) => void;
  onResetDemoData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  studentConsent,
  demoMode,
  onToggleDemoMode,
  onUpdateSettings,
  onUpdateStudentConsent,
  onResetDemoData,
}) => {
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flashSaved = (label = 'Preferences updated') => {
    setSavedNotice(label);
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleToggle = (key: keyof AppSettingsState, value: boolean) => {
    onUpdateSettings({ [key]: value });
    flashSaved();
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Preferences, Privacy & Demo Controls
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage check-in reminders, student consent-based counselor sharing, and prototype
            demonstration states.
          </p>
        </div>

        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savedNotice}</span>
          </span>
        )}
      </div>

      {/* Check-in Reminder Preferences */}
      <Card className="space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-950">
            Check-in Reminders
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose how often CampusWell AI sends gentle voluntary check-in prompts
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Reminder Cadence
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(['Daily', 'Twice Weekly', 'Weekly'] as const).map((cadence) => (
                <button
                  key={cadence}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ reminderCadence: cadence });
                    flashSaved();
                  }}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.reminderCadence === cadence
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cadence}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="reminder-time" className="block text-xs font-medium text-slate-700 mb-2">
              Preferred Time
            </label>
            <input
              id="reminder-time"
              type="time"
              value={settings.reminderTime}
              onChange={(e) => onUpdateSettings({ reminderTime: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:border-[#0284C7] focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {/* Privacy & Consent */}
      <Card className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-950">
            Privacy & Consent Controls
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Student check-ins remain private by default until you explicitly grant counselor sharing consent
          </p>
        </div>

        <div className="divide-y divide-slate-200/80">
          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Share my wellbeing check-ins with authorized counselors
              </p>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {studentConsent.hasGrantedCounselorConsent
                  ? 'Consent granted: authorized counselors can review your shared check-in record and coordinate follow-up. Turn off to return your record to private-only mode.'
                  : 'Currently private: your check-ins stay only on your Student Dashboard and are not sent to the Counselor Dashboard.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={studentConsent.hasGrantedCounselorConsent}
              onChange={(e) => {
                const granted = e.target.checked;
                onUpdateStudentConsent({
                  hasGrantedCounselorConsent: granted,
                  sharePriorHistory: granted ? studentConsent.sharePriorHistory || true : false,
                  grantedAt: granted ? new Date().toISOString() : undefined,
                });
                flashSaved();
              }}
              className="mt-1 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
            />
          </label>

          {studentConsent.hasGrantedCounselorConsent && (
            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Include my previous check-in history for counselor context
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  When enabled, your earlier check-ins are included so counselors can see your full
                  wellbeing trend. When disabled, only check-ins where you requested support are
                  shared.
                </p>
              </div>
              <input
                type="checkbox"
                checked={studentConsent.sharePriorHistory}
                onChange={(e) => {
                  onUpdateStudentConsent({ sharePriorHistory: e.target.checked });
                  flashSaved();
                }}
                className="mt-1 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
              />
            </label>
          )}

          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Include anonymized check-ins in campus analytics
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Helps the university allocate counseling hours during peak midterm and finals weeks
                without exposing identifiable student records.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.anonymousAnalyticsOptIn}
              onChange={(e) => handleToggle('anonymousAnalyticsOptIn', e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
            />
          </label>

          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Weekly personal wellbeing summary email
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Receive a private recap of your sleep, stress, and check-in balance every Sunday.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.emailDigest}
              onChange={(e) => handleToggle('emailDigest', e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
            />
          </label>
        </div>
      </Card>

      {/* Prototype Demonstration Controls */}
      <Card className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-950">
            Prototype Demonstration Controls
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect loading states, empty states, or clear locally submitted records to restore sample data
          </p>
        </div>

        <div className="divide-y divide-slate-200/80">
          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">Preview Loading States</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Displays skeleton placeholders across Student, Counselor, and Analytics dashboards.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.demoLoadingPreview}
              onChange={(e) => handleToggle('demoLoadingPreview', e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
            />
          </label>

          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">Preview Empty States</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Displays first-time empty state guidance across Student, Counselor, and Analytics views.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.demoEmptyPreview}
              onChange={(e) => handleToggle('demoEmptyPreview', e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900">
              Presentation Demonstration Mode (Non-Destructive)
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Opens an isolated fictional dataset with an 8-step guided workflow without altering or
              deleting your saved records.
            </p>
          </div>
          <Button
            variant={demoMode ? 'teal' : 'primary'}
            size="sm"
            onClick={onToggleDemoMode}
          >
            <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{demoMode ? 'Exit Demo Mode' : 'Launch Demo Mode'}</span>
          </Button>
        </div>

        <div className="pt-3 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Clears locally submitted check-ins and restores initial sample records.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onResetDemoData();
              flashSaved('Local session restored to default sample data');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Local Data</span>
          </Button>
        </div>
      </Card>
    </div>
  );
};
