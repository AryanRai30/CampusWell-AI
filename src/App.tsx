/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  DemoLoginModal,
  StudentRegistrationPayload,
} from './components/auth/DemoLoginModal';
import {
  DemoStepConfig,
  DemoWalkthroughBanner,
} from './components/demo/DemoWalkthroughBanner';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { DEMO_COUNSELOR, DEMO_STUDENT } from './data/demoData';
import { AISupportPage } from './pages/AISupportPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import {
  CounselorDashboard,
  FollowUpEntryPayload,
  ScheduleAppointmentPayload,
} from './pages/CounselorDashboard';
import { EarlyWarningPage } from './pages/EarlyWarningPage';
import { LandingPage } from './pages/LandingPage';
import { ProjectOverviewPage } from './pages/ProjectOverviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { WellbeingCheckInPage } from './pages/WellbeingCheckInPage';
import { buildEarlyWarningDataset } from './services/earlyWarningEngine';
import {
  CampusWellState,
  clearWellbeingState,
  createDemoSandboxState,
  createWelcomeChatMessage,
  loadWellbeingState,
  saveWellbeingState,
  StudentConsentState,
} from './services/wellbeingStore';
import {
  AppSettingsState,
  AppView,
  CheckInEntry,
  CounselorAppointment,
  FollowUpLogEntry,
  NavPageId,
  StudentProfile,
  SupportChatMessage,
  SupportRequest,
  SupportRequestStatus,
  UserRole,
} from './types/wellbeing';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [transitionLoading, setTransitionLoading] = useState(false);
  const [focusHistorySignal, setFocusHistorySignal] = useState(0);

  // Persisted user workspace state (never overwritten by Demo Mode)
  const [persistedState, setPersistedState] = useState<CampusWellState>(() =>
    loadWellbeingState()
  );

  // Non-destructive isolated Presentation Demonstration Mode sandbox
  const [demoMode, setDemoMode] = useState(false);
  const [demoStep, setDemoStep] = useState(1);
  const [demoSandboxState, setDemoSandboxState] = useState<CampusWellState>(() =>
    createDemoSandboxState()
  );

  // Persist ONLY real user state to localStorage
  useEffect(() => {
    saveWellbeingState(persistedState);
  }, [persistedState]);

  const activeState = demoMode ? demoSandboxState : persistedState;
  const updateActiveState = (updater: (prev: CampusWellState) => CampusWellState) => {
    if (demoMode) {
      setDemoSandboxState(updater);
    } else {
      setPersistedState(updater);
    }
  };

  const activeStudent = activeState.activeStudent;

  const earlyWarningData = useMemo(
    () =>
      buildEarlyWarningDataset({
        studentCheckIns: activeState.checkIns,
        activeStudent,
        studentConsent: activeState.studentConsent,
      }),
    [activeState.checkIns, activeStudent, activeState.studentConsent]
  );

  // Anonymized aggregate trend totals (contains zero identifiable student data)
  const aggregateTrends = useMemo(() => {
    return {
      worsening: earlyWarningData.allRecords.filter((r) => r.trend.direction === 'Worsening')
        .length,
      stable: earlyWarningData.allRecords.filter(
        (r) => r.trend.direction === 'Stable' || r.trend.direction === 'First Check-in'
      ).length,
      improving: earlyWarningData.allRecords.filter((r) => r.trend.direction === 'Improving')
        .length,
      supportRequests: earlyWarningData.sharedCounselorRecords.filter(
        (r) => r.latestCheckIn.requestedSupport
      ).length,
    };
  }, [earlyWarningData]);

  const enterWorkspace = (role: UserRole, targetPage?: NavPageId) => {
    setUserRole(role);
    setActivePage(targetPage ?? (role === 'counselor' ? 'counselor' : 'dashboard'));
    setView('app');
    setTransitionLoading(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.setTimeout(() => setTransitionLoading(false), 180);
  };

  const handleEnterDemoMode = () => {
    setDemoSandboxState(createDemoSandboxState());
    setDemoMode(true);
    setDemoStep(1);
    setUserRole('student');
    setActivePage('dashboard');
    setView('app');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleDemoMode = () => {
    if (demoMode) {
      setDemoMode(false);
    } else {
      handleEnterDemoMode();
    }
  };

  const handleSelectDemoStep = (step: DemoStepConfig) => {
    setDemoStep(step.stepNumber);
    setUserRole(step.role);
    setActivePage(step.page);
    if (step.openLogin) {
      setLoginModalOpen(true);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSwitchRole = (role: UserRole) => {
    setUserRole(role);
    if (role === 'counselor' && activePage === 'dashboard') {
      setActivePage('counselor');
    } else if (role === 'student' && activePage === 'counselor') {
      setActivePage('dashboard');
    }
  };

  const handleSignIn = (role: UserRole, useDemoStudent?: boolean) => {
    if (role === 'student' && useDemoStudent) {
      updateActiveState((prev) => ({
        ...prev,
        activeStudent: { ...DEMO_STUDENT, isDemoProfile: true },
      }));
    }
    enterWorkspace(role);
  };

  const handleRegisterStudent = (payload: StudentRegistrationPayload) => {
    const firstName = payload.name.trim().split(/\s+/)[0] || payload.name.trim();
    const generatedId = `CW-${Math.floor(5000 + (Date.now() % 4900))}`;
    const newProfile: StudentProfile = {
      id: generatedId,
      name: payload.name.trim(),
      firstName,
      email: payload.email.trim(),
      department: payload.department,
      year: payload.year,
      advisor: DEMO_COUNSELOR.name,
      checkInStreak: 0,
      reminderCadence: 'Twice Weekly',
      shareIndicatorsWithCounselors: false,
      isDemoProfile: false,
    };

    updateActiveState((prev) => ({
      ...prev,
      activeStudent: newProfile,
      // Keep user's previously submitted real check-ins (if any) and reset welcome greeting to their name
      chatMessages:
        prev.chatMessages.length <= 1
          ? [createWelcomeChatMessage(newProfile.firstName)]
          : prev.chatMessages,
    }));
    enterWorkspace('student', 'dashboard');
  };

  const handleSubmitCheckIn = (entry: CheckInEntry) => {
    updateActiveState((prev) => {
      const student = prev.activeStudent;
      const updatedCheckIns = [...prev.checkIns, entry];
      let updatedRequests = prev.supportRequests;
      let updatedConsent = prev.studentConsent;
      let updatedFollowUps = prev.followUpByStudentCode;
      let updatedSettings = prev.settings;

      // Strictly enforce consent-based sharing:
      // Only share identifiable records with counselors when student explicitly selects
      // "Yes, I would like counselor support"
      if (entry.requestedSupport) {
        const nextSharePriorHistory = Boolean(entry.sharePriorHistoryConsent);
        updatedConsent = {
          hasGrantedCounselorConsent: true,
          sharePriorHistory: nextSharePriorHistory || prev.studentConsent.sharePriorHistory,
          grantedAt: new Date().toISOString(),
        };
        updatedSettings = {
          ...prev.settings,
          counselorShareConsent: true,
        };

        const freshAnalysis = buildEarlyWarningDataset({
          studentCheckIns: updatedCheckIns,
          activeStudent: student,
          studentConsent: updatedConsent,
        }).counselorStudentRecord;

        const newRequest: SupportRequest = {
          id: `req-${Date.now()}`,
          studentCode: student.id,
          studentName: student.name,
          department: student.department,
          topic: `${entry.moodLabel} Mood · Counselor Support Request`,
          preferredChannel: entry.preferredChannel ?? 'Video Call',
          submittedAt: `${entry.date}, ${entry.time}`,
          waitTime: 'Just now',
          urgency: freshAnalysis?.warningLevel === 'RED' ? 'Priority' : 'Standard',
          status: 'pending',
          assignedTo: null,
          studentNote:
            entry.note ||
            `Student selected "Yes, I would like counselor support." (Stress ${entry.stress}/10, Sleep: ${entry.sleepQuality}).`,
          isSample: demoMode,
        };
        updatedRequests = [newRequest, ...prev.supportRequests];

        const existingWorkflow = prev.followUpByStudentCode[student.id];
        updatedFollowUps = {
          ...prev.followUpByStudentCode,
          [student.id]: {
            ...existingWorkflow,
            stage: 'Needs Outreach',
            updatedAt: new Date().toISOString(),
            history: existingWorkflow?.history ?? [],
          },
        };
      }

      return {
        ...prev,
        checkIns: updatedCheckIns,
        supportRequests: updatedRequests,
        studentConsent: updatedConsent,
        followUpByStudentCode: updatedFollowUps,
        settings: updatedSettings,
      };
    });
  };

  const handleCreateSupportRequest = (
    topic: string,
    channel: 'In-Person' | 'Video Call' | 'Secure Message',
    note: string,
    sharePriorHistory: boolean
  ) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    updateActiveState((prev) => {
      const student = prev.activeStudent;
      const newRequest: SupportRequest = {
        id: `req-${Date.now()}`,
        studentCode: student.id,
        studentName: student.name,
        department: student.department,
        topic,
        preferredChannel: channel,
        submittedAt: `Today, ${time}`,
        waitTime: 'Just now',
        urgency: 'Priority',
        status: 'pending',
        assignedTo: null,
        studentNote: note,
        isSample: demoMode,
      };

      const existingWorkflow = prev.followUpByStudentCode[student.id];
      return {
        ...prev,
        supportRequests: [newRequest, ...prev.supportRequests],
        studentConsent: {
          hasGrantedCounselorConsent: true,
          sharePriorHistory: sharePriorHistory || prev.studentConsent.sharePriorHistory,
          grantedAt: new Date().toISOString(),
        },
        followUpByStudentCode: {
          ...prev.followUpByStudentCode,
          [student.id]: {
            ...existingWorkflow,
            stage: 'Needs Outreach',
            updatedAt: new Date().toISOString(),
            history: existingWorkflow?.history ?? [],
          },
        },
        settings: {
          ...prev.settings,
          counselorShareConsent: true,
        },
      };
    });
  };

  // Record Counselor Follow-up Stage, Action Taken, Private Note & Optional Appointment
  // Strictly independent of the Early Warning Engine classification (GREEN/YELLOW/RED)
  const handleRecordFollowUp = (studentCode: string, payload: FollowUpEntryPayload) => {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const studentRecord = earlyWarningData.sharedCounselorRecords.find(
      (r) => r.studentCode === studentCode
    );

    const appointmentSummary = payload.scheduleAppointment
      ? `${payload.scheduleAppointment.date} at ${payload.scheduleAppointment.time} (${payload.scheduleAppointment.channel})`
      : undefined;

    const newLogEntry: FollowUpLogEntry = {
      id: `fu-${Date.now()}`,
      date: todayIso,
      time: timeLabel,
      recordedAtIso: now.toISOString(),
      counselorName: DEMO_COUNSELOR.name,
      stage: payload.stage,
      actionTaken: payload.actionTaken,
      privateNote: payload.privateNote,
      appointmentSummary,
    };

    updateActiveState((prev) => {
      const existing = prev.followUpByStudentCode[studentCode];
      const nextHistory = [newLogEntry, ...(existing?.history ?? [])];

      let nextAppointments = prev.appointments;
      if (payload.scheduleAppointment && studentRecord) {
        const createdAppointment: CounselorAppointment = {
          id: `apt-${Date.now()}`,
          studentCode: studentRecord.studentCode,
          studentName: studentRecord.studentName,
          department: studentRecord.department,
          date: payload.scheduleAppointment.date,
          time: payload.scheduleAppointment.time,
          channel: payload.scheduleAppointment.channel,
          purpose: payload.scheduleAppointment.purpose,
          status: 'Scheduled',
          counselorName: DEMO_COUNSELOR.name,
          createdAt: todayIso,
          isDemoRecord: demoMode || studentRecord.isDemoRecord,
        };
        nextAppointments = [createdAppointment, ...prev.appointments];
      }

      return {
        ...prev,
        appointments: nextAppointments,
        followUpByStudentCode: {
          ...prev.followUpByStudentCode,
          [studentCode]: {
            ...existing,
            stage: payload.stage,
            assignedCounselor:
              payload.stage === 'Needs Outreach'
                ? existing?.assignedCounselor
                : existing?.assignedCounselor ?? DEMO_COUNSELOR.name,
            lastFollowUpDate: todayIso,
            privateNotes: payload.privateNote || existing?.privateNotes,
            updatedAt: now.toISOString(),
            history: nextHistory,
          },
        },
      };
    });
  };

  // Schedule Counselor Appointment (Consented Students Only)
  const handleScheduleAppointment = (payload: ScheduleAppointmentPayload) => {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newAppointment: CounselorAppointment = {
      id: `apt-${Date.now()}`,
      studentCode: payload.studentCode,
      studentName: payload.studentName,
      department: payload.department,
      date: payload.date,
      time: payload.time,
      channel: payload.channel,
      purpose: payload.purpose,
      status: 'Scheduled',
      counselorName: DEMO_COUNSELOR.name,
      createdAt: todayIso,
      isDemoRecord: demoMode || payload.isDemoRecord,
    };

    const logEntry: FollowUpLogEntry = {
      id: `fu-apt-${Date.now()}`,
      date: todayIso,
      time: timeLabel,
      recordedAtIso: now.toISOString(),
      counselorName: DEMO_COUNSELOR.name,
      stage: 'Scheduled',
      actionTaken: `Scheduled ${payload.channel} appointment: ${payload.purpose}`,
      privateNote: '',
      appointmentSummary: `${payload.date} at ${payload.time} (${payload.channel})`,
    };

    updateActiveState((prev) => {
      const existing = prev.followUpByStudentCode[payload.studentCode];
      const nextStage =
        existing?.stage === 'In Follow-up' ? 'In Follow-up' : 'Scheduled';
      return {
        ...prev,
        appointments: [newAppointment, ...prev.appointments],
        followUpByStudentCode: {
          ...prev.followUpByStudentCode,
          [payload.studentCode]: {
            ...existing,
            stage: nextStage,
            assignedCounselor: existing?.assignedCounselor ?? DEMO_COUNSELOR.name,
            lastFollowUpDate: todayIso,
            updatedAt: now.toISOString(),
            history: [logEntry, ...(existing?.history ?? [])],
          },
        },
      };
    });
  };

  // Reschedule, Complete, or Cancel Counselor Appointment
  const handleUpdateAppointment = (
    appointmentId: string,
    updates: Partial<Pick<CounselorAppointment, 'status' | 'date' | 'time' | 'channel' | 'purpose'>>
  ) => {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    updateActiveState((prev) => {
      const target = prev.appointments.find((a) => a.id === appointmentId);
      const nextAppointments = prev.appointments.map((apt) =>
        apt.id === appointmentId ? { ...apt, ...updates, updatedAt: todayIso } : apt
      );

      if (!target) {
        return { ...prev, appointments: nextAppointments };
      }

      const existing = prev.followUpByStudentCode[target.studentCode];
      const nextStage =
        updates.status === 'Completed'
          ? existing?.stage === 'Resolved'
            ? 'Resolved'
            : 'In Follow-up'
          : updates.status === 'Rescheduled'
          ? 'Scheduled'
          : existing?.stage ?? 'Needs Outreach';

      const actionLabel =
        updates.status === 'Completed'
          ? `Completed ${target.channel} appointment (${target.purpose})`
          : updates.status === 'Rescheduled'
          ? `Rescheduled appointment to ${updates.date ?? target.date} at ${updates.time ?? target.time}`
          : updates.status === 'Cancelled'
          ? `Cancelled appointment scheduled for ${target.date} at ${target.time}`
          : 'Updated appointment details';

      const logEntry: FollowUpLogEntry = {
        id: `fu-apt-upd-${Date.now()}`,
        date: todayIso,
        time: timeLabel,
        recordedAtIso: now.toISOString(),
        counselorName: DEMO_COUNSELOR.name,
        stage: nextStage,
        actionTaken: actionLabel,
        privateNote: '',
        appointmentSummary:
          updates.status === 'Rescheduled'
            ? `${updates.date ?? target.date} at ${updates.time ?? target.time} (${updates.channel ?? target.channel})`
            : undefined,
      };

      return {
        ...prev,
        appointments: nextAppointments,
        followUpByStudentCode: {
          ...prev.followUpByStudentCode,
          [target.studentCode]: {
            ...existing,
            stage: nextStage,
            assignedCounselor: existing?.assignedCounselor ?? DEMO_COUNSELOR.name,
            lastFollowUpDate: todayIso,
            updatedAt: now.toISOString(),
            history: [logEntry, ...(existing?.history ?? [])],
          },
        },
      };
    });
  };

  const handleUpdateRequestStatus = (
    requestId: string,
    status: SupportRequestStatus,
    assignedTo: string | null
  ) => {
    updateActiveState((prev) => ({
      ...prev,
      supportRequests: prev.supportRequests.map((item) =>
        item.id === requestId ? { ...item, status, assignedTo } : item
      ),
    }));
  };

  // Private Student AI Support Assistant chat history
  const handleAppendChatMessages = (newMessages: SupportChatMessage[]) => {
    updateActiveState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, ...newMessages],
    }));
  };

  const handleClearChat = () => {
    updateActiveState((prev) => ({
      ...prev,
      chatMessages: [createWelcomeChatMessage(prev.activeStudent.firstName)],
    }));
  };

  const handleUpdateSettings = (partial: Partial<AppSettingsState>) => {
    updateActiveState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleUpdateStudentConsent = (partial: Partial<StudentConsentState>) => {
    updateActiveState((prev) => {
      const nextConsent: StudentConsentState = {
        ...prev.studentConsent,
        ...partial,
      };
      return {
        ...prev,
        studentConsent: nextConsent,
        settings: {
          ...prev.settings,
          counselorShareConsent: nextConsent.hasGrantedCounselorConsent,
        },
      };
    });
  };

  const handleResetDemoData = () => {
    if (demoMode) {
      setDemoSandboxState(createDemoSandboxState());
    } else {
      setPersistedState(clearWellbeingState());
    }
  };

  const isLoading = transitionLoading || activeState.settings.demoLoadingPreview;
  const isEmptyPreview = activeState.settings.demoEmptyPreview;

  // Pending counselor cases counted strictly from consent-shared records
  const pendingAlertCount = earlyWarningData.sharedCounselorRecords.filter((rec) => {
    const stage = activeState.followUpByStudentCode[rec.studentCode]?.stage ?? 'Needs Outreach';
    return stage !== 'Resolved';
  }).length;

  const totalCampusCheckIns = 1276 + activeState.checkIns.length;
  const submittedCheckIns = activeState.checkIns.filter((entry) => !entry.isSample);

  const loginModalElement = (
    <DemoLoginModal
      open={loginModalOpen}
      onClose={() => setLoginModalOpen(false)}
      activeStudent={activeStudent}
      onSignIn={handleSignIn}
      onRegisterStudent={handleRegisterStudent}
    />
  );

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onGetStarted={() => enterWorkspace('student', 'dashboard')}
          onOpenLogin={() => setLoginModalOpen(true)}
          onQuickEnterRole={(role) => enterWorkspace(role)}
          onOpenProjectOverview={() => enterWorkspace('student', 'project-overview')}
          onLaunchDemoMode={handleEnterDemoMode}
        />
        {loginModalElement}
      </>
    );
  }

  return (
    <>
      <AppShell
        activePage={activePage}
        onSelectPage={(page) => {
          setActivePage(page);
          // Never auto-escalate a student into counselor role when clicking Counselor Dashboard
          if (page === 'dashboard' && userRole === 'counselor') {
            setUserRole('student');
          }
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        userRole={userRole}
        activeStudent={activeStudent}
        onSwitchRole={handleSwitchRole}
        onOpenLogin={() => setLoginModalOpen(true)}
        demoMode={demoMode}
        onToggleDemoMode={handleToggleDemoMode}
        onBackToLanding={() => {
          setView('landing');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        pendingAlertCount={isEmptyPreview ? 0 : pendingAlertCount}
        demoBanner={
          demoMode ? (
            <DemoWalkthroughBanner
              currentStep={demoStep}
              onSelectStep={handleSelectDemoStep}
              onResetSandbox={() => setDemoSandboxState(createDemoSandboxState())}
              onExitDemoMode={() => setDemoMode(false)}
            />
          ) : undefined
        }
      >
        {activePage === 'dashboard' && (
          <StudentDashboard
            activeStudent={activeStudent}
            checkIns={activeState.checkIns}
            earlyWarningRecord={earlyWarningData.studentRecord}
            studentConsent={activeState.studentConsent}
            focusHistorySignal={focusHistorySignal}
            onGoToCheckIn={() => setActivePage('checkin')}
            onGoToAssistant={() => setActivePage('ai-assistant')}
            onCreateSupportRequest={handleCreateSupportRequest}
            isLoading={isLoading}
            isEmptyPreview={isEmptyPreview}
          />
        )}

        {activePage === 'checkin' && (
          <WellbeingCheckInPage
            submittedCheckIns={submittedCheckIns}
            onSubmitCheckIn={handleSubmitCheckIn}
            onGoToDashboard={(focusHistory) => {
              setUserRole('student');
              setActivePage('dashboard');
              if (focusHistory) {
                setFocusHistorySignal((n) => n + 1);
              } else {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
          />
        )}

        {activePage === 'early-warning' && (
          <EarlyWarningPage
            userRole={userRole}
            studentRecord={earlyWarningData.studentRecord}
            studentConsent={activeState.studentConsent}
            sharedRecords={userRole === 'counselor' ? earlyWarningData.sharedCounselorRecords : []}
            counts={earlyWarningData.counts}
            aggregateTrends={aggregateTrends}
            privateOnlyCount={earlyWarningData.privateOnlyCount}
            followUpByStudentCode={
              userRole === 'counselor' ? activeState.followUpByStudentCode : {}
            }
            onGoToCounselor={() => {
              setActivePage('counselor');
            }}
            onGoToCheckIn={() => setActivePage('checkin')}
            onSwitchToCounselorRole={() => setUserRole('counselor')}
            isLoading={isLoading}
            isEmptyPreview={isEmptyPreview}
          />
        )}

        {activePage === 'ai-assistant' && (
          <ErrorBoundary
            scopeLabel="AI Support Assistant"
            onFallbackNavigate={() => {
              setUserRole('student');
              setActivePage('dashboard');
            }}
            fallbackNavigateLabel="Return to Student Dashboard"
          >
            <AISupportPage
              activeStudent={activeStudent}
              messages={activeState.chatMessages}
              onAppendMessages={handleAppendChatMessages}
              onClearConversation={handleClearChat}
              onCreateSupportRequest={handleCreateSupportRequest}
              onGoToCheckIn={() => setActivePage('checkin')}
              onGoToDashboard={() => {
                setUserRole('student');
                setActivePage('dashboard');
              }}
              onGoToEarlyWarning={() => setActivePage('early-warning')}
            />
          </ErrorBoundary>
        )}

        {activePage === 'counselor' && (
          <CounselorDashboard
            userRole={userRole}
            totalCheckInsCount={totalCampusCheckIns}
            sharedRecords={userRole === 'counselor' ? earlyWarningData.sharedCounselorRecords : []}
            privateOnlyCount={earlyWarningData.privateOnlyCount}
            supportRequests={userRole === 'counselor' ? activeState.supportRequests : []}
            followUpByStudentCode={
              userRole === 'counselor' ? activeState.followUpByStudentCode : {}
            }
            appointments={userRole === 'counselor' ? activeState.appointments : []}
            onRecordFollowUp={handleRecordFollowUp}
            onScheduleAppointment={handleScheduleAppointment}
            onUpdateAppointment={handleUpdateAppointment}
            onUpdateRequestStatus={handleUpdateRequestStatus}
            onGoToAnalytics={() => setActivePage('analytics')}
            onGoToStudentDashboard={() => {
              setUserRole('student');
              setActivePage('dashboard');
            }}
            onAuthorizeCounselorDemo={() => setUserRole('counselor')}
            isLoading={isLoading}
            isEmptyPreview={isEmptyPreview}
          />
        )}

        {activePage === 'analytics' && (
          <AnalyticsPage isLoading={isLoading} isEmptyPreview={isEmptyPreview} />
        )}

        {activePage === 'project-overview' && (
          <ProjectOverviewPage
            demoMode={demoMode}
            onLaunchDemoMode={handleEnterDemoMode}
            onGoToStudentDashboard={() => {
              setUserRole('student');
              setActivePage('dashboard');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onGoToAssistant={() => {
              setUserRole('student');
              setActivePage('ai-assistant');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            settings={activeState.settings}
            studentConsent={activeState.studentConsent}
            demoMode={demoMode}
            onToggleDemoMode={handleToggleDemoMode}
            onUpdateSettings={handleUpdateSettings}
            onUpdateStudentConsent={handleUpdateStudentConsent}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </AppShell>
      {loginModalElement}
    </>
  );
}
