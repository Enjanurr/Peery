import type { ReactNode } from 'react';

interface CardProps {
  as?: 'div' | 'section';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  children: ReactNode;
}

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export default function Card({
  as: Tag = 'div',
  padding = 'md',
  className = '',
  children,
}: CardProps) {
  return (
    <Tag
      className={`rounded-[var(--radius-card)] border border-border-subtle bg-surface-card ${PADDING_CLASSES[padding]} ${className}`}
    >
      {children}
    </Tag>
  );
}
