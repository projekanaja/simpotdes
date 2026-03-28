import { Mail, Shield } from 'lucide-react';
import { DeleteUserButton } from './DeleteUserButton';
import { RoleSelect } from './RoleSelect';

type UserRole = 'ADMIN' | 'RESEARCHER' | 'USER';

interface UserCardProps {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    role: UserRole;
    createdAt: Date;
  };
  isCurrentUser: boolean;
}

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: 'bg-purple-100 text-purple-700',
  RESEARCHER: 'bg-blue-100 text-blue-700',
  USER: 'bg-gray-100 text-gray-700',
};

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Admin',
  RESEARCHER: 'Researcher',
  USER: 'User',
};

export function UserCard({ user, isCurrentUser }: UserCardProps) {
  const displayName = user.name?.trim() || 'Tanpa Nama';
  const email = user.email || '-';

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-emerald-500 text-lg font-semibold text-white">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-gray-800">{displayName}</h3>
            <p className="truncate text-sm text-gray-500">{email}</p>
          </div>
        </div>

        {isCurrentUser && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
            Akun Aktif
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${ROLE_BADGE_STYLES[user.role]}`}>
          <Shield className="h-3 w-3" />
          {ROLE_LABELS[user.role]}
        </span>
        <span className="text-xs text-gray-400">
          Bergabung {formatDate(user.createdAt)}
        </span>
      </div>

      <div className="mt-5 space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">
            Role Akses
          </label>
          <RoleSelect
            userId={user.id}
            currentRole={user.role}
            userName={displayName}
            disabled={isCurrentUser}
          />
          {isCurrentUser && (
            <p className="mt-1 text-xs text-gray-400">
              Role akun yang sedang dipakai tidak dapat diturunkan dari halaman ini.
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <a
            href={user.email ? `mailto:${user.email}` : '#'}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 py-2 text-sm transition ${
              user.email
                ? 'text-gray-600 hover:bg-gray-50'
                : 'pointer-events-none text-gray-400'
            }`}
          >
            <Mail className="h-4 w-4" />
            Email
          </a>
          <DeleteUserButton
            userId={user.id}
            userName={displayName}
            disabled={isCurrentUser}
          />
        </div>
      </div>
    </div>
  );
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
