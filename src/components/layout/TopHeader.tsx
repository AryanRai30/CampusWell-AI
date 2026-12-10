import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { NavPageId, UserRole } from '../../types/wellbeing';
import { Button } from '../ui/Button';

interface TopHeaderProps {
  activePage: NavPageId;
  userRole: UserRole;
  onSwitchRole: (role: UserRole) => void;
  onOpenMobileMenu: () => void;
  onStartCheckIn: () => void;
}

const PAGE_TITLES: Record<NavPageId, string> = {
  dashboard: 'Student Dashboard',
  checkin: 'Wellbeing Check-in',
  'early-warning': 'Early Warning Indicators',
  'ai-assistant': 'AI Support Assistant',
  counselor: 'Counselor Dashboard',
  analytics: 'Campus Analytics',
  'project-overview': 'Project Overview',
  settings: 'Settings & Demo Controls',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activePage,
  userRole,
  onSwitchRole,
  onOpenMobileMenu,
  onStartCheckIn,
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden h-10 w-10 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-400 whitespace-nowrap">Workspace</span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
          <span className="font-display font-semibold text-slate-900 truncate">
            {PAGE_TITLES[activePage]}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div
          className="hidden md:flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Switch perspective"
        >
          <button
            type="button"
            onClick={() => onSwitchRole('student')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              userRole === 'student'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => onSwitchRole('counselor')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              userRole === 'counselor'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Counselor
          </button>
        </div>

        {activePage !== 'checkin' && (
          <Button variant="primary" size="sm" onClick={onStartCheckIn}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">New Check-in</span>
            <span className="sm:hidden">Check-in</span>
          </Button>
        )}
      </div>
    </header>
  );
};
