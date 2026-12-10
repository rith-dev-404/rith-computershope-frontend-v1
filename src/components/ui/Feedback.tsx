import type { ReactNode } from 'react';
import { AlertIcon, CheckCircleIcon, InfoIcon } from '@/components/Icons';
import { cn } from '@/lib/cn';

export type BadgeTone = 'neutral' | 'indigo' | 'success' | 'warning' | 'danger';

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn('badge', `badge--${tone}`, className)}>{children}</span>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {icon && <span className="empty__icon">{icon}</span>}
      <h3 className="empty__title">{title}</h3>
      {description && <p className="empty__text">{description}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export type AlertTone = 'info' | 'warning' | 'danger' | 'success';

export function Alert({
  tone = 'info',
  title,
  children,
  action,
}: {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const Icon = tone === 'success' ? CheckCircleIcon : tone === 'info' ? InfoIcon : AlertIcon;

  return (
    <div className={cn('alert', `alert--${tone}`)} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="alert__icon">
        <Icon size={18} />
      </span>
      <div className="alert__content">
        {title && <strong className="alert__title">{title}</strong>}
        <div className="alert__text">{children}</div>
      </div>
      {action && <div className="alert__action">{action}</div>}
    </div>
  );
}
