import React, { useState } from 'react';
import { NavPageId, StudentProfile, UserRole } from '../../types/wellbeing';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';

interface AppShellProps {
  activePage: NavPageId;
  onSelectPage: (page: NavPageId) => void;
  userRole: UserRole;
  activeStudent: StudentProfile;
  onSwitchRole: (role: UserRole) => void;
  onOpenLogin: () => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onBackToLanding: () => void;
  pendingAlertCount: number;
  demoBanner?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activePage,
  onSelectPage,
  userRole,
  activeStudent,
  onSwitchRole,
  onOpenLogin,
  demoMode,
  onToggleDemoMode,
  onBackToLanding,
  pendingAlertCount,
  demoBanner,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        userRole={userRole}
        activeStudent={activeStudent}
        onSwitchRole={onSwitchRole}
        onOpenLogin={onOpenLogin}
        demoMode={demoMode}
        onToggleDemoMode={onToggleDemoMode}
        onBackToLanding={onBackToLanding}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        pendingAlertCount={pendingAlertCount}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeader
          activePage={activePage}
          userRole={userRole}
          onSwitchRole={onSwitchRole}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onStartCheckIn={() => onSelectPage('checkin')}
        />
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {demoBanner}
          {children}
        </main>
      </div>
    </div>
  );
};
