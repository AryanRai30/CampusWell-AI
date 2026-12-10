import React from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { WarningLevel } from '../../types/wellbeing';

interface WarningBadgeProps {
  level: WarningLevel;
  size?: 'sm' | 'md';
  className?: string;
}

const WARNING_BADGE_CONFIG: Record<
  WarningLevel,
  {
    label: string;
    containerClass: string;
    iconClass: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  GREEN: {
    label: 'Green – Normal',
    containerClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    iconClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  YELLOW: {
    label: 'Yellow – Needs Attention',
    containerClass: 'bg-amber-50 text-amber-800 border-amber-200',
    iconClass: 'text-amber-700',
    Icon: Clock,
  },
  RED: {
    label: 'Red – Priority Follow-up',
    containerClass: 'bg-red-50 text-red-800 border-red-200',
    iconClass: 'text-red-700',
    Icon: AlertTriangle,
  },
};

/**
 * Unified, non-diagnostic Warning Level badge derived strictly from the single
 * Early Warning Engine classification (Green: Normal, Yellow: Needs Attention,
 * Red: Priority Follow-up). Always independent from Counselor Follow-up Stages.
 */
export const WarningBadge: React.FC<WarningBadgeProps> = ({
  level,
  size = 'sm',
  className = '',
}) => {
  const { label, containerClass, iconClass, Icon } = WARNING_BADGE_CONFIG[level];
  const sizeClass =
    size === 'md' ? 'px-3 py-1.5 text-xs gap-2' : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-md border font-semibold whitespace-nowrap shrink-0 ${containerClass} ${sizeClass} ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
