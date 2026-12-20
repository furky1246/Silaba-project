import type { MasterStatus } from '../../types/master';

interface StatusBadgeProps {
  status: MasterStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const isAktif = status === 'Aktif';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-badge text-[11.5px] leading-[16px] font-semibold border ${
        isAktif
          ? 'bg-success-soft text-success border-success-border'
          : 'bg-surface-muted text-text-secondary border-border'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isAktif ? 'bg-success' : 'bg-text-secondary/60'
        }`}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}
