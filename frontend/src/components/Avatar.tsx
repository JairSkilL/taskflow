import type { User } from '@/lib/types';

/** Inicial del primer nombre (por ejemplo, "J" para Juan Pérez) */
export function initialOf(name = '') {
  return name.trim().charAt(0).toUpperCase() || '?';
}

interface AvatarProps {
  user: Pick<User, 'name' | 'avatar' | 'avatarColor'> | null;
  size?: number;
  className?: string;
}

/** Foto de perfil del usuario, o su inicial sobre el color que eligió */
export default function Avatar({ user, size = 34, className = '' }: AvatarProps) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  if (user?.avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatar} alt="" className={`avatar avatar-photo ${className}`} style={style} />;
  }
  return (
    <span className={`avatar avatar-${user?.avatarColor ?? 'tinta'} ${className}`} style={style} aria-hidden>
      {initialOf(user?.name)}
    </span>
  );
}
