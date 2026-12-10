import React from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  LogIn,
  MessageSquareHeart,
  Presentation,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { DEMO_COUNSELOR } from '../../data/demoData';
import { NavPageId, StudentProfile, UserRole } from '../../types/wellbeing';
import { Logo } from '../ui/Logo';

interface SidebarProps {
  activePage: NavPageId;
  onSelectPage: (page: NavPageId) => void;
  userRole: UserRole;
  activeStudent: StudentProfile;
  onSwitchRole: (role: UserRole) => void;
  onOpenLogin: () => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onBackToLanding: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingAlertCount: number;
}

interface NavItemConfig {
  id: NavPageId;
  label: string;
  icon: React.FC<{ className?: string }>;
  section: 'wellbeing' | 'care';
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'wellbeing' },
  { id: 'checkin', label: 'Wellbeing Check-in', icon: ClipboardCheck, section: 'wellbeing' },
  { id: 'early-warning', label: 'Early Warning', icon: ShieldAlert, section: 'wellbeing' },
  { id: 'ai-assistant', label: 'AI Support Assistant', icon: MessageSquareHeart, section: 'wellbeing' },
  { id: 'counselor', label: 'Counselor Dashboard', icon: Users, section: 'care' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, section: 'care' },
  { id: 'project-overview', label: 'Project Overview', icon: BookOpen, section: 'care' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'care' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  userRole,
  activeStudent,
  onSwitchRole,
  onOpenLogin,
  demoMode,
  onToggleDemoMode,
  onBackToLanding,
  mobileOpen,
  onCloseMobile,
  pendingAlertCount,
}) => {
  const handleNavClick = (id: NavPageId) => {
    onSelectPage(id);
    onCloseMobile();
  };

  const renderNavList = (items: NavItemConfig[]) => (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-sky-50 text-[#0369A1] font-semibold'
                  : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-[#0369A1]' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'counselor' && userRole === 'counselor' && pendingAlertCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-teal-700 font-semibold shrink-0">
                  {pendingAlertCount}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/90">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 shrink-0">
        <button
          type="button"
          onClick={onBackToLanding}
          className="text-left cursor-pointer focus-visible:rounded-md"
          title="Return to CampusWell AI Landing Page"
        >
          <Logo size="sm" />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile role switcher (mirrors TopHeader switcher on narrow viewports) */}
      <div className="md:hidden px-4 pt-3.5 pb-1">
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Switch perspective on mobile"
        >
          <button
            type="button"
            onClick={() => {
              onSwitchRole('student');
              onCloseMobile();
            }}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              userRole === 'student'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student View
          </button>
          <button
            type="button"
            onClick={() => {
              onSwitchRole('counselor');
              onCloseMobile();
            }}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              userRole === 'counselor'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Counselor View
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6" aria-label="Primary Sidebar">
        <div>
          <p className="px-3.5 mb-2 text-xs font-medium text-slate-400">
            Student Wellbeing
          </p>
          {renderNavList(NAV_ITEMS.filter((i) => i.section === 'wellbeing'))}
        </div>

        <div className="pt-4 border-t border-slate-200/70">
          <p className="px-3.5 mb-2 text-xs font-medium text-slate-400">
            Campus Care & Presentation
          </p>
          {renderNavList(NAV_ITEMS.filter((i) => i.section === 'care'))}
        </div>
      </nav>

      <div className="p-4 border-t border-slate-200/80 space-y-2.5 shrink-0 bg-slate-50/60">
        <div className="px-1">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {userRole === 'student' ? activeStudent.name : DEMO_COUNSELOR.name}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {userRole === 'student'
              ? `${activeStudent.department} · ${
                  demoMode || activeStudent.isDemoProfile ? 'Demo Student' : 'Registered Student'
                }`
              : `${DEMO_COUNSELOR.title} · Demo`}
          </p>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onToggleDemoMode();
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              demoMode
                ? 'bg-sky-100 text-[#0369A1] hover:bg-sky-200/70'
                : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/60'
            }`}
          >
            <Presentation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{demoMode ? 'Exit Presentation Demo' : 'Presentation Demo Mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenLogin();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Sign In / Register Student</span>
          </button>

          <button
            type="button"
            onClick={onBackToLanding}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Back to Landing Page</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block lg:w-[264px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[276px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
