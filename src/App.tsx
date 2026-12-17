import { useEffect, useRef, useState } from 'react'
import { FormField } from './components/FormField'
import { SuccessReceipt } from './components/SuccessReceipt'
import type {
  GuestFormData,
  GuestFormErrors,
  SubmitErrorPayload,
  SubmitSuccessPayload,
} from './types/guest'
import {
  formatDisplayDate,
  getCurrentVisitDateTime,
  getIndonesianDayName,
} from './utils/dateTime'
import {
  countCompletedRequired,
  REQUIRED_FIELDS,
  validateGuestForm,
} from './utils/validation'

function createInitialFormData(): GuestFormData {
  const { hari, tanggal, jam } = getCurrentVisitDateTime()
  return {
    hari,
    tanggal,
    jam,
    nama: '',
    jabatan: '',
    alamat: '',
    instansi: '',
    maksud: '',
    kesanPesan: '',
    diterimaOleh: '',
    keterangan: '',
  }
}

const INPUT_BASE_CLASS =
  'glass-input w-full min-h-[48px] rounded-xl px-4 py-3 text-base'

export function App() {
  const [formData, setFormData] = useState<GuestFormData>(() =>
    createInitialFormData(),
  )
  const [errors, setErrors] = useState<GuestFormErrors>({})
  const [shakeKey, setShakeKey] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successReceipt, setSuccessReceipt] =
    useState<SubmitSuccessPayload | null>(null)
  const [spinSyncCount, setSpinSyncCount] = useState(0)
  const [liveClock, setLiveClock] = useState(() => new Date())

  const errorBannerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveClock(new Date())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const completedCount = countCompletedRequired(formData)
  const progressPercent = Math.round(
    (completedCount / REQUIRED_FIELDS.length) * 100,
  )

  const liveTimeText = liveClock.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const liveDateSummary = `${getIndonesianDayName(
    `${liveClock.getFullYear()}-${String(liveClock.getMonth() + 1).padStart(2, '0')}-${String(liveClock.getDate()).padStart(2, '0')}`,
  )}, ${formatDisplayDate(
    `${liveClock.getFullYear()}-${String(liveClock.getMonth() + 1).padStart(2, '0')}-${String(liveClock.getDate()).padStart(2, '0')}`,
  )}`

  function updateField<K extends keyof GuestFormData>(
    key: K,
    value: GuestFormData[K],
  ) {
    setFormData((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'tanggal' && typeof value === 'string' && value) {
        next.hari = getIndonesianDayName(value)
      }
      return next
    })

    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }

    if (submitError) {
      setSubmitError(null)
    }
  }

  function handleSyncCurrentTime() {
    const now = getCurrentVisitDateTime()
    setFormData((prev) => ({
      ...prev,
      hari: now.hari,
      tanggal: now.tanggal,
      jam: now.jam,
    }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next.hari
      delete next.tanggal
      delete next.jam
      return next
    })
    setSpinSyncCount((c) => c + 1)
  }

  function handleClearForm() {
    setFormData(createInitialFormData())
    setErrors({})
    setSubmitError(null)
  }

  async function submitToServer() {
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const response = await fetch('/api/tamu', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const rawText = await response.text()
      let data: SubmitSuccessPayload | SubmitErrorPayload | null = null
      try {
        data = JSON.parse(rawText) as
          | SubmitSuccessPayload
          | SubmitErrorPayload
      } catch {
        data = null
      }

      if (!response.ok || !data || !data.ok) {
        if (data && 'fieldErrors' in data && data.fieldErrors) {
          setErrors(data.fieldErrors)
          setShakeKey((k) => k + 1)
        }
        setSubmitError(
          data?.message ||
            `Server merespons status ${response.status}. Silakan periksa konfigurasi API atau coba kirim ulang.`,
        )
        window.requestAnimationFrame(() => {
          errorBannerRef.current?.focus()
        })
        return
      }

      setSuccessReceipt(data)
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      })
    } catch {
      setSubmitError(
        'Koneksi ke server terganggu. Isian Anda tetap aman, silakan periksa jaringan lalu tekan Coba Kirim Ulang.',
      )
      window.requestAnimationFrame(() => {
        errorBannerRef.current?.focus()
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const validationErrors = validateGuestForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setShakeKey((k) => k + 1)

      const firstErrorKey = Object.keys(validationErrors)[0]
      if (firstErrorKey) {
        const invalidEl = document.getElementById(firstErrorKey)
        invalidEl?.focus()
        invalidEl?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'auto'
            : 'smooth',
          block: 'center',
        })
      }
      return
    }

    await submitToServer()
  }

  function handleNewGuest() {
    setSuccessReceipt(null)
    setFormData(createInitialFormData())
    setErrors({})
    setSubmitError(null)
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      {/* Full-screen Modern Islamic School Campus Background */}
      <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img
          src="/bg-sekolah-modern.jpg"
          alt=""
          width={1344}
          height={756}
          fetchPriority="high"
          className="anim-bg-drift h-full w-full object-cover object-center"
        />
        <div className="bg-photo-scrim absolute inset-0" />
      </div>

      <a href="#formulir-tamu" className="skip-link">
        Langsung ke formulir kedatangan tamu
      </a>

      <div className="relative z-10 flex min-h-dvh flex-col justify-between px-3 py-5 sm:px-6 sm:py-10">
        <main
          id="formulir-tamu"
          tabIndex={-1}
          className="mx-auto w-full max-w-2xl"
        >
          {successReceipt ? (
            <SuccessReceipt receipt={successReceipt} onReset={handleNewGuest} />
          ) : (
            <section
              aria-labelledby="page-heading"
              className="glass-form-card anim-enter rounded-[26px] p-5 sm:rounded-[30px] sm:p-8"
            >
              {/* Card Header: Crest + Title + Motion Control */}
              <header className="flex flex-col gap-4 border-b border-white/20 pb-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="anim-crest flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-white/95 p-1.5 shadow-md sm:h-16 sm:w-16">
                      <img
                        src="/logo-ash-shalihin.png"
                        alt="Logo Pondok Pesantren Ash-Shalihin"
                        width={164}
                        height={148}
                        fetchPriority="high"
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold tracking-wide text-gold-400 sm:text-sm">
                        Pondok Pesantren Ash-Shalihin
                      </p>
                      <h1
                        id="page-heading"
                        className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
                      >
                        Buku Tamu Digital
                      </h1>
                      <p className="text-xs text-white/85 sm:text-sm">
                        Sulawesi Selatan,Gowa
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Clock + Completion Progress */}
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-medium text-white/95">
                      {liveDateSummary}
                    </span>
                    <span className="inline-flex items-center gap-2 font-semibold text-gold-400 tabular-nums">
                      <span
                        className="h-2 w-2 rounded-full bg-gold-400"
                        aria-hidden="true"
                      />
                      {liveTimeText}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-white/90">
                      <span>
                        Kelengkapan: {completedCount} dari{' '}
                        {REQUIRED_FIELDS.length} kolom wajib
                      </span>
                      <span className="font-bold text-gold-400 tabular-nums">
                        {progressPercent}%
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15"
                      role="progressbar"
                      aria-valuenow={progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Progres pengisian formulir"
                    >
                      <div
                        className="anim-shimmer motion-surface h-full rounded-full bg-gradient-to-r from-[#8FB85C] via-gold-400 to-white transition-[width] duration-500 ease-out"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </header>

              {submitError ? (
                <div
                  ref={errorBannerRef}
                  role="alert"
                  tabIndex={-1}
                  className="anim-enter mt-5 rounded-2xl border border-[#F04438] bg-[#FEF3F2] p-4 text-[#7A271A] shadow-md"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      <svg
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#B42318]"
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          stroke="currentColor"
                          strokeWidth="1.75"
                        />
                        <path
                          d="M10 6V10.5M10 13.75H10.01"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div>
                        <h2 className="text-sm font-bold text-[#7A271A]">
                          Pengiriman Data Gagal
                        </h2>
                        <p className="mt-0.5 text-xs leading-relaxed">
                          {submitError}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={submitToServer}
                      disabled={isSubmitting}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#B42318] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#912018] active:scale-95 disabled:opacity-60"
                    >
                      Coba Kirim Ulang
                    </button>
                  </div>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
                {/* 01: Waktu Kedatangan */}
                <section
                  id="bagian-waktu"
                  aria-labelledby="heading-waktu"
                  className="glass-section-group anim-enter anim-delay-1 scroll-mt-6 rounded-2xl border border-white/15 p-3.5 sm:p-4"
                >
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                    <h2
                      id="heading-waktu"
                      className="text-base font-bold text-white sm:text-lg"
                    >
                      Waktu Kedatangan
                    </h2>
                    <button
                      type="button"
                      onClick={handleSyncCurrentTime}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/45 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
                    >
                      <svg
                        key={spinSyncCount}
                        className={`h-3.5 w-3.5 ${spinSyncCount > 0 ? 'anim-spin-once' : ''}`}
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M16.5 10A6.5 6.5 0 1 1 14.59 5.41M16.5 3.5V6.5H13.5"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Waktu Sekarang
                    </button>
                  </div>

                  <div className="grid grid-cols-1 items-start gap-3.5 sm:grid-cols-12">
                    <FormField
                      id="hari"
                      label="Hari"
                      required
                      error={errors.hari}
                      isValid={formData.hari.trim().length > 0}
                      shakeKey={shakeKey}
                      className="sm:col-span-3"
                    >
                      <input
                        id="hari"
                        name="hari"
                        type="text"
                        required
                        value={formData.hari}
                        onChange={(e) => updateField('hari', e.target.value)}
                        placeholder="Hari"
                        aria-invalid={Boolean(errors.hari)}
                        aria-describedby={
                          errors.hari ? 'hari-error' : undefined
                        }
                        className={`${INPUT_BASE_CLASS} h-[48px] ${errors.hari ? 'glass-input-error' : ''}`}
                      />
                    </FormField>

                    <FormField
                      id="tanggal"
                      label="Tanggal"
                      required
                      error={errors.tanggal}
                      isValid={formData.tanggal.trim().length > 0}
                      shakeKey={shakeKey}
                      className="sm:col-span-5"
                    >
                      <input
                        id="tanggal"
                        name="tanggal"
                        type="date"
                        required
                        value={formData.tanggal}
                        onChange={(e) => updateField('tanggal', e.target.value)}
                        aria-invalid={Boolean(errors.tanggal)}
                        aria-describedby={
                          errors.tanggal ? 'tanggal-error' : undefined
                        }
                        className={`${INPUT_BASE_CLASS} h-[48px] ${errors.tanggal ? 'glass-input-error' : ''}`}
                      />
                    </FormField>

                    <FormField
                      id="jam"
                      label="Jam"
                      required
                      error={errors.jam}
                      isValid={formData.jam.trim().length > 0}
                      shakeKey={shakeKey}
                      className="sm:col-span-4"
                    >
                      <input
                        id="jam"
                        name="jam"
                        type="time"
                        required
                        value={formData.jam}
                        onChange={(e) => updateField('jam', e.target.value)}
                        aria-invalid={Boolean(errors.jam)}
                        aria-describedby={errors.jam ? 'jam-error' : undefined}
                        className={`${INPUT_BASE_CLASS} h-[48px] ${errors.jam ? 'glass-input-error' : ''}`}
                      />
                    </FormField>
                  </div>
                </section>

                {/* 02: Identitas Tamu */}
                <section
                  id="bagian-identitas"
                  aria-labelledby="heading-identitas"
                  className="glass-section-group anim-enter anim-delay-2 scroll-mt-6 rounded-2xl border border-white/15 p-3.5 sm:p-4"
                >
                  <h2
                    id="heading-identitas"
                    className="mb-3.5 text-base font-bold text-white sm:text-lg"
                  >
                    Identitas Tamu
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="nama"
                      label="Nama Lengkap"
                      required
                      error={errors.nama}
                      isValid={formData.nama.trim().length >= 2}
                      shakeKey={shakeKey}
                    >
                      <div className="relative">
                        <input
                          id="nama"
                          name="nama"
                          type="text"
                          autoComplete="name"
                          required
                          value={formData.nama}
                          onChange={(e) => updateField('nama', e.target.value)}
                          placeholder="Nama lengkap tamu"
                          aria-invalid={Boolean(errors.nama)}
                          aria-describedby={
                            errors.nama ? 'nama-error' : undefined
                          }
                          className={`${INPUT_BASE_CLASS} pr-10 ${errors.nama ? 'glass-input-error' : ''}`}
                        />
                        <svg
                          className="pointer-events-none absolute top-1/2 right-3.5 h-5 w-5 -translate-y-1/2 text-white/80"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="10"
                            cy="6.5"
                            r="3.25"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M4 16.5C4.6 13.7 7 12 10 12C13 12 15.4 13.7 16 16.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </FormField>

                    <FormField
                      id="jabatan"
                      label="Jabatan"
                      required
                      error={errors.jabatan}
                      isValid={formData.jabatan.trim().length > 0}
                      shakeKey={shakeKey}
                    >
                      <div className="relative">
                        <input
                          id="jabatan"
                          name="jabatan"
                          type="text"
                          autoComplete="organization-title"
                          required
                          value={formData.jabatan}
                          onChange={(e) =>
                            updateField('jabatan', e.target.value)
                          }
                          placeholder="Contoh: Wali Santri / Staf"
                          aria-invalid={Boolean(errors.jabatan)}
                          aria-describedby={
                            errors.jabatan ? 'jabatan-error' : undefined
                          }
                          className={`${INPUT_BASE_CLASS} pr-10 ${errors.jabatan ? 'glass-input-error' : ''}`}
                        />
                        <svg
                          className="pointer-events-none absolute top-1/2 right-3.5 h-4.5 w-4.5 -translate-y-1/2 text-white/80"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <rect
                            x="3"
                            y="6"
                            width="14"
                            height="10"
                            rx="2"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3H11.5A1.5 1.5 0 0 1 13 4.5V6"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                        </svg>
                      </div>
                    </FormField>

                    <FormField
                      id="instansi"
                      label="Instansi / Departemen"
                      required
                      error={errors.instansi}
                      isValid={formData.instansi.trim().length > 0}
                      shakeKey={shakeKey}
                      className="sm:col-span-2"
                    >
                      <div className="relative">
                        <input
                          id="instansi"
                          name="instansi"
                          type="text"
                          autoComplete="organization"
                          required
                          value={formData.instansi}
                          onChange={(e) =>
                            updateField('instansi', e.target.value)
                          }
                          placeholder="Nama instansi, sekolah, kantor, atau Pribadi"
                          aria-invalid={Boolean(errors.instansi)}
                          aria-describedby={
                            errors.instansi ? 'instansi-error' : undefined
                          }
                          className={`${INPUT_BASE_CLASS} pr-10 ${errors.instansi ? 'glass-input-error' : ''}`}
                        />
                        <svg
                          className="pointer-events-none absolute top-1/2 right-3.5 h-4.5 w-4.5 -translate-y-1/2 text-white/80"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M3.5 17H16.5M5 17V4.5L10 3L15 4.5V17M8 7.5H8.01M12 7.5H12.01M8 11H8.01M12 11H12.01"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </FormField>

                    <FormField
                      id="alamat"
                      label="Alamat"
                      required
                      error={errors.alamat}
                      isValid={formData.alamat.trim().length >= 5}
                      shakeKey={shakeKey}
                      className="sm:col-span-2"
                    >
                      <div className="relative">
                        <textarea
                          id="alamat"
                          name="alamat"
                          rows={2}
                          autoComplete="street-address"
                          required
                          value={formData.alamat}
                          onChange={(e) =>
                            updateField('alamat', e.target.value)
                          }
                          placeholder="Alamat tempat tinggal atau alamat kantor"
                          aria-invalid={Boolean(errors.alamat)}
                          aria-describedby={
                            errors.alamat ? 'alamat-error' : undefined
                          }
                          className={`${INPUT_BASE_CLASS} min-h-[84px] resize-y pr-10 ${errors.alamat ? 'glass-input-error' : ''}`}
                        />
                        <svg
                          className="pointer-events-none absolute top-3.5 right-3.5 h-4.5 w-4.5 text-white/80"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M10 17S15.5 12.2 15.5 8.25A5.5 5.5 0 0 0 4.5 8.25C4.5 12.2 10 17 10 17Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx="10"
                            cy="8.25"
                            r="1.75"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                        </svg>
                      </div>
                    </FormField>
                  </div>
                </section>

                {/* 03: Detail Kunjungan */}
                <section
                  id="bagian-kunjungan"
                  aria-labelledby="heading-kunjungan"
                  className="glass-section-group anim-enter anim-delay-3 scroll-mt-6 rounded-2xl border border-white/15 p-3.5 sm:p-4"
                >
                  <h2
                    id="heading-kunjungan"
                    className="mb-3.5 text-base font-bold text-white sm:text-lg"
                  >
                    Detail Kunjungan
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="maksud"
                      label="Maksud Kedatangan"
                      required
                      error={errors.maksud}
                      isValid={formData.maksud.trim().length >= 4}
                      shakeKey={shakeKey}
                      className="sm:col-span-2"
                    >
                      <div className="relative">
                        <textarea
                          id="maksud"
                          name="maksud"
                          rows={2}
                          required
                          value={formData.maksud}
                          onChange={(e) =>
                            updateField('maksud', e.target.value)
                          }
                          placeholder="Jelaskan keperluan kunjungan Anda di pesantren"
                          aria-invalid={Boolean(errors.maksud)}
                          aria-describedby={
                            errors.maksud ? 'maksud-error' : undefined
                          }
                          className={`${INPUT_BASE_CLASS} min-h-[88px] resize-y pr-10 ${errors.maksud ? 'glass-input-error' : ''}`}
                        />
                        <svg
                          className="pointer-events-none absolute top-3.5 right-3.5 h-4.5 w-4.5 text-white/80"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M5 4.5H15A1.5 1.5 0 0 1 16.5 6V14A1.5 1.5 0 0 1 15 15.5H5A1.5 1.5 0 0 1 3.5 14V6A1.5 1.5 0 0 1 5 4.5Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M6.5 8.5H13.5M6.5 11.5H11"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </FormField>

                    <FormField
                      id="diterimaOleh"
                      label="Diterima Oleh"
                      required
                      error={errors.diterimaOleh}
                      isValid={formData.diterimaOleh.trim().length > 0}
                      shakeKey={shakeKey}
                    >
                      <div className="relative">
                        <input
                          id="diterimaOleh"
                          name="diterimaOleh"
                          type="text"
                          required
                          value={formData.diterimaOleh}
                          onChange={(e) =>
                            updateField('diterimaOleh', e.target.value)
                          }
                          placeholder="Nama ustadz, guru, atau staf"
                          aria-invalid={Boolean(errors.diterimaOleh)}
                          aria-describedby={
                            errors.diterimaOleh
                              ? 'diterimaOleh-error'
                              : undefined
                          }
                          className={`${INPUT_BASE_CLASS} pr-10 ${errors.diterimaOleh ? 'glass-input-error' : ''}`}
                        />
                        <svg
                          className="pointer-events-none absolute top-1/2 right-3.5 h-4.5 w-4.5 -translate-y-1/2 text-white/80"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M11 6.5A3 3 0 1 1 5 6.5A3 3 0 0 1 11 6.5ZM2.5 16C3.1 13.7 5.2 12.2 8 12.2C10.8 12.2 12.9 13.7 13.5 16M13.5 10L15 11.5L18 8.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </FormField>

                    <FormField
                      id="keterangan"
                      label="Keterangan"
                      optionalTag="Opsional"
                      error={errors.keterangan}
                      shakeKey={shakeKey}
                    >
                      <input
                        id="keterangan"
                        name="keterangan"
                        type="text"
                        value={formData.keterangan}
                        onChange={(e) =>
                          updateField('keterangan', e.target.value)
                        }
                        placeholder="Catatan tambahan (bila ada)"
                        aria-invalid={Boolean(errors.keterangan)}
                        aria-describedby={
                          errors.keterangan ? 'keterangan-error' : undefined
                        }
                        className={`${INPUT_BASE_CLASS} ${errors.keterangan ? 'glass-input-error' : ''}`}
                      />
                    </FormField>
                  </div>
                </section>

                {/* 04: Kesan dan Pesan */}
                <section
                  id="bagian-catatan"
                  aria-labelledby="heading-catatan"
                  className="glass-section-group anim-enter anim-delay-4 scroll-mt-6 rounded-2xl border border-white/15 p-3.5 sm:p-4"
                >
                  <div className="mb-3.5 flex items-center justify-between gap-2">
                    <h2
                      id="heading-catatan"
                      className="text-base font-bold text-white sm:text-lg"
                    >
                      Kesan dan Pesan
                    </h2>
                    <span className="rounded-md border border-white/30 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white">
                      Opsional
                    </span>
                  </div>

                  <FormField
                    id="kesanPesan"
                    label="Kesan dan Pesan Selama Berkunjung"
                    helperText="Boleh dikosongkan bila Anda mengisi formulir saat baru tiba."
                    error={errors.kesanPesan}
                    shakeKey={shakeKey}
                  >
                    <textarea
                      id="kesanPesan"
                      name="kesanPesan"
                      rows={3}
                      value={formData.kesanPesan}
                      onChange={(e) =>
                        updateField('kesanPesan', e.target.value)
                      }
                      placeholder="Tulis kesan, pesan, atau saran untuk Pondok Pesantren Ash-Shalihin (opsional)"
                      aria-invalid={Boolean(errors.kesanPesan)}
                      aria-describedby={
                        errors.kesanPesan
                          ? 'kesanPesan-error'
                          : 'kesanPesan-hint'
                      }
                      className={`${INPUT_BASE_CLASS} min-h-[96px] resize-y ${errors.kesanPesan ? 'glass-input-error' : ''}`}
                    />
                  </FormField>
                </section>

                {/* Reference-matched Gradient Submit + Clear Action */}
                <div className="anim-enter anim-delay-4 flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={handleClearForm}
                    disabled={isSubmitting}
                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-white/45 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 active:scale-[0.97] disabled:opacity-50 sm:w-auto"
                  >
                    Bersihkan Isian
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="anim-shimmer inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#5D7E38] via-[#2C6B35] to-[#0B6636] px-8 py-3.5 text-base font-bold text-white shadow-[0_14px_32px_-8px_rgba(0,0,0,0.5)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.97] disabled:opacity-75 sm:flex-1"
                  >
                    {isSubmitting ? (
                      <>
                        <svg
                          className="h-5 w-5 animate-spin"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="currentColor"
                            strokeOpacity="0.3"
                            strokeWidth="3"
                          />
                          <path
                            d="M21 12A9 9 0 0 0 12 3"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span>Menyimpan data kunjungan...</span>
                      </>
                    ) : (
                      <span>Catat Kedatangan</span>
                    )}
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>

        <footer className="mt-8 text-center text-xs text-white/90 sm:text-sm">
          <p className="font-semibold text-white">
            Pondok Pesantren Ash-Shalihin, Gowa
          </p>
          <p className="mt-0.5 text-white/80">
            Catatan kunjungan tersimpan langsung ke arsip administrasi tamu pesantren.
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
