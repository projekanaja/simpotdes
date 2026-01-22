/**
 * InstructionList - Reusable numbered instruction list component
 */

import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface InstructionStep {
  /** Step content */
  content: string | ReactNode;
}

export interface InstructionListProps {
  /** List of steps */
  steps: InstructionStep[];
  /** Title for the instruction list */
  title?: string;
  /** Accent color for step numbers */
  accentColor?: 'blue' | 'emerald' | 'amber';
  /** Additional class names */
  className?: string;
}

const colorMap = {
  blue: 'bg-blue-100 text-blue-600',
  emerald: 'bg-emerald-100 text-emerald-600',
  amber: 'bg-amber-100 text-amber-600',
};

export function InstructionList({ 
  steps, 
  title, 
  accentColor = 'blue',
  className 
}: InstructionListProps) {
  return (
    <div className={cn('rounded-xl bg-white p-6 shadow-sm', className)}>
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-gray-800">{title}</h2>
      )}
      <ol className="space-y-3 text-sm text-gray-600">
        {steps.map((step, index) => (
          <li key={index} className="flex gap-3">
            <span className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium',
              colorMap[accentColor]
            )}>
              {index + 1}
            </span>
            <span>{step.content}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export interface LinkListProps {
  /** Title for the list */
  title?: string;
  /** List of links */
  links: Array<{
    label: string;
    href: string;
    external?: boolean;
  }>;
  /** Additional class names */
  className?: string;
}

export function LinkList({ title, links, className }: LinkListProps) {
  return (
    <div className={cn('rounded-xl bg-white p-6 shadow-sm', className)}>
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-gray-800">{title}</h2>
      )}
      <ul className="space-y-2 text-sm text-gray-600">
        {links.map((link, index) => (
          <li key={index} className="flex items-start gap-2">
            <span className="text-emerald-500">•</span>
            <a 
              href={link.href} 
              target={link.external ? '_blank' : undefined} 
              rel={link.external ? 'noopener noreferrer' : undefined}
              className="text-blue-600 hover:underline"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
