import { AxiosError } from 'axios';
import type { ApiErrorResponse } from '../types/auth';

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID');

export function formatRupiah(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) {
    return rupiahFormatter.format(0);
  }
  return rupiahFormatter.format(numeric);
}

export function formatNumber(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) {
    return '0';
  }
  return numberFormatter.format(numeric);
}

export function formatTanggal(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const normalized = dateString.includes('T') ? dateString : `${dateString}T00:00:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getFirstDayOfMonthIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

export interface ExtractedApiError {
  status: number | null;
  message: string;
  fieldErrors: Record<string, string>;
}

export function extractApiError(
  error: unknown,
  fallbackMessage = 'Terjadi kesalahan saat memproses permintaan.',
): ExtractedApiError {
  if (error instanceof AxiosError) {
    const status = error.response?.status ?? null;
    const data = error.response?.data as ApiErrorResponse | undefined;

    const fieldErrors: Record<string, string> = {};
    if (data?.errors && typeof data.errors === 'object') {
      for (const [key, messages] of Object.entries(data.errors)) {
        if (Array.isArray(messages) && messages.length > 0) {
          fieldErrors[key] = messages[0];
        }
      }
    }

    if (!error.response) {
      return {
        status: null,
        message: 'Tidak dapat terhubung ke server API. Periksa koneksi atau pastikan server aktif.',
        fieldErrors,
      };
    }

    return {
      status,
      message: data?.message || fallbackMessage,
      fieldErrors,
    };
  }

  return {
    status: null,
    message: fallbackMessage,
    fieldErrors: {},
  };
}
