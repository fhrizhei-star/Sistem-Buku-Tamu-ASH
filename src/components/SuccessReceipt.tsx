import type { SubmitSuccessPayload } from '../types/guest'
import { formatDisplayDate } from '../utils/dateTime'

interface SuccessReceiptProps {
  receipt: SubmitSuccessPayload
  onReset: () => void
}

export function SuccessReceipt({ receipt, onReset }: SuccessReceiptProps) {
  const { submitted, mode, formattedDate } = receipt

  const summaryRows = [
    {
      label: 'Waktu Kedatangan',
      value: `${submitted.hari}, ${formatDisplayDate(submitted.tanggal)} pukul ${submitted.jam}`,
    },
    { label: 'Nama Tamu', value: submitted.nama },
    { label: 'Jabatan', value: submitted.jabatan },
    { label: 'Instansi / Departemen', value: submitted.instansi },
    { label: 'Alamat', value: submitted.alamat },
    { label: 'Maksud Kedatangan', value: submitted.maksud },
    { label: 'Diterima Oleh', value: submitted.diterimaOleh },
    ...(submitted.kesanPesan.trim()
      ? [{ label: 'Kesan dan Pesan', value: submitted.kesanPesan }]
      : []),
    ...(submitted.keterangan.trim()
      ? [{ label: 'Keterangan', value: submitted.keterangan }]
      : []),
  ]

  return (
    <section
      aria-labelledby="success-heading"
      className="glass-form-card anim-enter rounded-[28px] p-6 text-white sm:p-9"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-5 flex h-24 w-24 items-center justify-center">
          <span
            className="anim-orbit absolute -top-1 right-1 h-3 w-3 rounded-[3px] bg-gold-400"
            aria-hidden="true"
          />
          <span
            className="anim-orbit absolute bottom-1 -left-1 h-2.5 w-2.5 rounded-[3px] bg-white"
            style={{ animationDelay: '0.9s' }}
            aria-hidden="true"
          />
          <svg
            className="h-20 w-20 text-gold-400"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="rgba(255,255,255,0.12)"
              stroke="#FCE24F"
              strokeWidth="3"
              className="anim-check-circle"
            />
            <path
              d="M20 33L28.5 41.5L45 24"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="anim-check-mark"
            />
          </svg>
        </div>

        <h2
          id="success-heading"
          className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          Kedatangan Berhasil Dicatat
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">
          Terima kasih, {submitted.nama}. Data kunjungan Anda ke Pondok Pesantren
          Ash-Shalihin telah tercatat pada {formattedDate}.
        </p>

        {mode === 'local-preview' ? (
          <div
            role="status"
            className="mt-4 w-full rounded-2xl border border-gold-400/60 bg-black/30 px-4 py-3 text-left text-xs leading-relaxed text-white sm:text-sm"
          >
            <strong className="font-bold text-gold-400">
              Mode Pratinjau Lokal:
            </strong>{' '}
            Variabel kredensial Google Sheets belum diatur di{' '}
            <code className="font-mono">.env</code>.
          </div>
        ) : (
          <div
            role="status"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white sm:text-sm"
          >
            <svg
              className="h-4 w-4 shrink-0 text-gold-400"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 8.5L6.5 12L13 4.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Tersimpan ke Google Sheets Pondok Pesantren Ash-Shalihin
          </div>
        )}
      </div>

      <dl className="mt-7 divide-y divide-white/15 rounded-2xl border border-white/25 bg-black/20 px-4 py-2 sm:px-6">
        {summaryRows.map((item, idx) => (
          <div
            key={item.label}
            className="anim-enter flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            style={{ animationDelay: `${110 + idx * 45}ms` }}
          >
            <dt className="shrink-0 text-xs font-semibold uppercase tracking-wide text-white/75 sm:w-44">
              {item.label}
            </dt>
            <dd className="break-words text-sm font-medium text-white sm:text-right">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={onReset}
          className="anim-shimmer inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5D7E38] via-[#2C6B35] to-[#0B6636] px-7 py-3.5 text-base font-bold text-white shadow-[0_14px_30px_-10px_rgba(0,0,0,0.45)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.97] sm:w-auto"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 4.5V15.5M4.5 10H15.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          Catat Tamu Berikutnya
        </button>
      </div>
    </section>
  )
}
