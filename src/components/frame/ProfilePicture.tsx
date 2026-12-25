import type { AuthUser } from '../../types/kabmeet';
import { Avatar } from '../ui';

/** The picture of the signed-in person, or the initials. `level` (0 to 1) draws the ring: how far it is to the next level. */
export function ProfilePicture({ user, size = 36, level }: { user: AuthUser; size?: number; level?: number }) {
  const box = size + 6;
  const r = box / 2 - 1;
  const round = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <svg viewBox={`0 0 ${box} ${box}`} aria-hidden="true" className="absolute inset-0 -rotate-90">
        <circle cx={box / 2} cy={box / 2} r={r} fill="none" stroke="var(--border-subtle)" strokeWidth="2" />
        {level !== undefined && (
          <circle cx={box / 2} cy={box / 2} r={r} fill="none" stroke="var(--accent-text)" strokeWidth="2" strokeLinecap="round" strokeDasharray={`${round * Math.min(1, Math.max(0, level))} ${round}`} />
        )}
      </svg>
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
      ) : (
        <Avatar userId={user.id} name={user.nickname?.trim() || user.fullName} size={size} />
      )}
    </span>
  );
}
