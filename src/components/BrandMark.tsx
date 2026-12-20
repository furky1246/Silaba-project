import { Boxes } from 'lucide-react';

interface BrandMarkProps {
  variant?: 'login' | 'sidebar';
}

export function BrandMark({ variant = 'sidebar' }: BrandMarkProps) {
  if (variant === 'login') {
    return (
      <div className="flex flex-col items-center">
        <div className="pb-1.5 flex items-center gap-[10px]">
          <div className="h-11 w-11 rounded-card bg-primary shadow-card flex items-center justify-center shrink-0">
            <Boxes className="h-6 w-6 text-white" strokeWidth={1.9} aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-[6px]">
              <span className="text-[22px] leading-[28px] font-bold tracking-[-0.025em] text-primary">
                SILABA
              </span>
              <span className="px-[6px] py-[1.5px] rounded-badge bg-accent-soft text-accent-text text-[11px] leading-[15px] font-semibold">
                ERP
              </span>
            </div>
            <span className="text-[10.5px] leading-[15px] font-semibold tracking-[0.05em] uppercase text-text-secondary">
              TOKO PUTRA SENTOSA
            </span>
          </div>
        </div>
        <p className="pt-0.5 text-[11.5px] leading-[16px] font-semibold tracking-[0.05em] uppercase text-primary text-center">
          SISTEM PENGELOLAAN STOK &amp; PERHITUNGAN LABA
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="h-8 w-8 rounded-[9px] bg-primary shadow-card flex items-center justify-center shrink-0">
        <Boxes className="h-[18px] w-[18px] text-white" strokeWidth={1.9} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[16px] leading-[20px] font-bold tracking-[-0.025em] text-primary">
            SILABA
          </span>
          <span className="px-1.5 py-[1px] rounded-badge bg-accent-soft text-accent-text text-[10px] leading-[13px] font-semibold">
            ERP
          </span>
        </div>
        <p className="text-[10px] leading-[13px] font-semibold tracking-[0.05em] uppercase text-text-secondary truncate">
          Toko Putra Sentosa
        </p>
      </div>
    </div>
  );
}
