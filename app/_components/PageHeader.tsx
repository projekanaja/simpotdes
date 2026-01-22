/**
 * PageHeader - Reusable page header component
 */

import { type ReactNode } from 'react';

export interface PageHeaderProps {
  /** Main title */
  title: string;
  /** Subtitle/description */
  description?: string;
  /** Optional actions on the right side */
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-8 flex items-start justify-between">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
        {description && (
          <p className="text-gray-500">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
