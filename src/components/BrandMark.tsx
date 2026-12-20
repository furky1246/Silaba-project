import { Boxes } from 'lucide-react';

interface BrandMarkProps {
  variant?: 'login' | 'sidebar';
}

export function BrandMark({ variant = 'sidebar' }: BrandMarkProps) {
  if (variant === 'login') {
    return (
      <div className="flex flex-col items-center">
        <div className="pb-2 flex items-center gap-[10px]">
          <div className="h-12 w-12 rounded-card bg-primary shadow-card flex items-center justify-center shrink-0">
            <Boxes className="h-7 w-7 text-white" strokeWidth={1.85} aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-[6px]">
              <span className="text-[24px] leading-[32px] font-bold tracking-[-0.025em] text-primary">
                SILABA
              </span>
              <span className="px-[6px] py-[2px] rounded-badge bg-accent-soft text-accent-text text-[12px] leading-[16px] font-semibold">
                ERP
              </span>
            </div>
            <span className="text-[11px] leading-[16.5px] font-semibold tracking-[0.05em] uppercase text-text-secondary">
              TOKO PUTRA SENTOSA
            </span>
          </div>
        </div>
        <p className="pt-1 text-[12px] leading-[16px] font-semibold tracking-[0.05em] uppercase text-primary text-center">
          SISTEM PENGELOLAAN STOK &amp; PERHITUNGAN LABA
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="h-9 w-9 rounded-[10px] bg-primary shadow-card flex items-center justify-center shrink-0">
        <Boxes className="h-5 w-5 text-white" strokeWidth={1.9} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[18px] leading-[22px] font-bold tracking-[-0.025em] text-primary">
            SILABA
          </span>
          <span className="px-1.5 py-[1px] rounded-badge bg-accent-soft text-accent-text text-[10px] leading-[14px] font-semibold">
            ERP
          </span>
        </div>
        <p className="text-[10px] leading-[14px] font-semibold tracking-[0.05em] uppercase text-text-secondary truncate">
          Toko Putra Sentosa
        </p>
      </div>
    </div>
  );
}
