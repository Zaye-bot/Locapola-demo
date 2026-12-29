import { useEffect, useState } from 'react';
import type { AuthUser } from '../lib/auth';
import { getAccountInitials, getSafeAvatarUrl } from '../lib/account';

export function AccountAvatar({ user, className = '' }: { user: AuthUser; className?: string }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [user.id, user.avatarUrl]);

  const avatarUrl = getSafeAvatarUrl(user.avatarUrl);
  const classes = `h-8 w-8 shrink-0 rounded-full border border-line object-cover ${className}`;

  if (avatarUrl && !imageFailed) {
    return (
      <img
        src={avatarUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className={classes}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${classes} grid place-items-center bg-surface text-[11px] font-semibold text-ink`}
    >
      {getAccountInitials(user)}
    </span>
  );
}
