/**
 * Card - Reusable card container component
 */

import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface CardProps {
  /** Card title */
  title?: string;
  /** Card content */
  children: ReactNode;
  /** Additional class names */
  className?: string;
  /** Padding size */
  padding?: 'sm' | 'md' | 'lg';
}

const paddingMap = {
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Card({ title, children, className, padding = 'md' }: CardProps) {
  return (
    <div className={cn('rounded-xl bg-white shadow-sm', paddingMap[padding], className)}>
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-gray-800">{title}</h2>
      )}
      {children}
    </div>
  );
}

export interface CardGridProps {
  /** Grid columns configuration */
  cols?: 1 | 2 | 3 | 4;
  /** Gap size */
  gap?: 'sm' | 'md' | 'lg';
  /** Card content */
  children: ReactNode;
  /** Additional class names */
  className?: string;
}

const colsMap = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

const gapMap = {
  sm: 'gap-4',
  md: 'gap-6',
  lg: 'gap-8',
};

export function CardGrid({ cols = 3, gap = 'md', children, className }: CardGridProps) {
  return (
    <div className={cn('grid', colsMap[cols], gapMap[gap], className)}>
      {children}
    </div>
  );
}
