import type { TaskStatus } from '@/lib/types';

export default function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`badge badge-${status}`}>{status === 'completada' ? 'Completada' : 'Pendiente'}</span>
  );
}
