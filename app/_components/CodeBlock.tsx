/**
 * CodeBlock - Reusable code/preformatted text display component
 */

import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface CodeBlockProps {
  /** Code content */
  children: ReactNode;
  /** Title above the code block */
  title?: string;
  /** Additional description */
  description?: string;
  /** Light or dark theme */
  theme?: 'light' | 'dark';
  /** Additional class names */
  className?: string;
}

export function CodeBlock({ 
  children, 
  title, 
  description,
  theme = 'dark',
  className 
}: CodeBlockProps) {
  const themeStyles = theme === 'dark' 
    ? 'bg-gray-900 text-gray-300' 
    : 'bg-gray-50 text-gray-700';

  return (
    <div className={cn('rounded-xl bg-white p-6 shadow-sm', className)}>
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-gray-800">{title}</h2>
      )}
      {description && (
        <p className="mb-3 text-sm text-gray-600">{description}</p>
      )}
      <div className={cn('rounded-lg p-4 text-xs font-mono overflow-x-auto', themeStyles)}>
        <pre className="whitespace-pre-wrap">{children}</pre>
      </div>
    </div>
  );
}

export interface KeyValueListProps {
  /** Title for the section */
  title?: string;
  /** Description */
  description?: string;
  /** Key-value pairs */
  items: Array<{
    key: string;
    value: string;
    isExample?: boolean;
  }>;
  /** Additional class names */
  className?: string;
}

export function KeyValueList({ title, description, items, className }: KeyValueListProps) {
  return (
    <div className={cn('rounded-xl bg-white p-6 shadow-sm', className)}>
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-gray-800">{title}</h2>
      )}
      {description && (
        <p className="mb-3 text-sm text-gray-600">{description}</p>
      )}
      <div className="rounded-lg bg-gray-50 p-3 text-xs font-mono">
        {items.map((item, index) => (
          <p key={index} className={item.isExample ? 'text-gray-500 mt-1' : 'text-gray-600'}>
            {item.isExample && <span className="text-gray-400">Contoh: </span>}
            {item.key}: {item.value}
          </p>
        ))}
      </div>
    </div>
  );
}
