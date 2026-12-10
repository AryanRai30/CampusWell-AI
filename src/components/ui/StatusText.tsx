import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info } from 'lucide-react';

export type SemanticTone = 'steady' | 'moderate' | 'elevated' | 'neutral';

interface StatusTextProps {
  tone: SemanticTone;
  label: string;
  showIcon?: boolean;
  className?: string;
}

const toneStyles: Record<SemanticTone, { text: string; Icon: React.FC<{ className?: string }> }> = {
  steady: { text: 'text-teal-700', Icon: CheckCircle2 },
  moderate: { text: 'text-amber-700', Icon: Clock },
  elevated: { text: 'text-red-700', Icon: AlertTriangle },
  neutral: { text: 'text-slate-600', Icon: Info },
};

/**
 * Unboxed semantic status label paired with an explicit icon and readable text
 * so state is never communicated by color alone and never uses static pill clutter.
 */
export const StatusText: React.FC<StatusTextProps> = ({
  tone,
  label,
  showIcon = true,
  className = '',
}) => {
  const { text, Icon } = toneStyles[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${text} ${className}`}>
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
};
