import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getRouteMeta } from '../config/navigation';

export function PlaceholderPage() {
  const location = useLocation();
  const meta = getRouteMeta(location.pathname);
  const isDashboard = location.pathname === '/';

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      <section className="bg-surface border border-border rounded-card shadow-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border-subtle">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-badge bg-primary-soft text-primary text-[12px] leading-[16px] font-semibold tabular-nums">
              {meta.ucCode}
            </span>
            {meta.section && (
              <span className="text-[12px] leading-[16px] font-medium text-text-secondary">
                Modul {meta.section}
              </span>
            )}
          </div>
          <span className="px-2.5 py-0.5 rounded-badge bg-accent-soft text-accent-text text-[12px] leading-[16px] font-semibold">
            Pondasi Tahap 1
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-text-primary">
            {meta.title}
          </h2>
          <p className="text-[14px] leading-[21px] text-text-secondary max-w-3xl">
            {meta.description}
          </p>
        </div>

        <div className="pt-2">
          <h3 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.05em] text-text-secondary mb-3">
            Cakupan Fitur Sesuai Spesifikasi
          </h3>
          <ul className="flex flex-col gap-2">
            {meta.plannedCapabilities.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[14px] leading-[20px] text-text-primary"
              >
                <CheckCircle2
                  className="h-4 w-4 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {isDashboard && (
        <section
          aria-label="Akses cepat modul"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <Link
            to="/pembelian/baru"
            className="group bg-surface border border-border rounded-card p-4 shadow-card hover:border-primary transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <p className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                Pembelian
              </p>
              <p className="mt-1 text-[15px] leading-[22px] font-semibold text-text-primary group-hover:text-primary transition-colors">
                Catat Pembelian Baru
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
              <span>Buka halaman</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/penjualan/baru"
            className="group bg-surface border border-border rounded-card p-4 shadow-card hover:border-primary transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <p className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                Penjualan
              </p>
              <p className="mt-1 text-[15px] leading-[22px] font-semibold text-text-primary group-hover:text-primary transition-colors">
                Catat Penjualan Baru
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
              <span>Buka halaman</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/barang/stok"
            className="group bg-surface border border-border rounded-card p-4 shadow-card hover:border-primary transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <p className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                Barang
              </p>
              <p className="mt-1 text-[15px] leading-[22px] font-semibold text-text-primary group-hover:text-primary transition-colors">
                Lihat Stok &amp; Batch
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
              <span>Buka halaman</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        </section>
      )}
    </div>
  );
}
