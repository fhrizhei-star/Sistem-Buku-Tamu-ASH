import type {
  GuestFormData,
  GuestFormErrors,
  RequiredGuestField,
} from '../types/guest'

export const REQUIRED_FIELDS: readonly RequiredGuestField[] = [
  'hari',
  'tanggal',
  'jam',
  'nama',
  'jabatan',
  'alamat',
  'instansi',
  'maksud',
  'diterimaOleh',
]

export interface FormSectionMeta {
  id: string
  number: string
  shortLabel: string
  title: string
  description: string
  requiredKeys: readonly RequiredGuestField[]
}

export const FORM_SECTIONS: readonly FormSectionMeta[] = [
  {
    id: 'bagian-waktu',
    number: '01',
    shortLabel: '1. Waktu',
    title: 'Waktu Kedatangan',
    description: 'Terisi otomatis sesuai waktu setempat dan bisa disesuaikan.',
    requiredKeys: ['hari', 'tanggal', 'jam'],
  },
  {
    id: 'bagian-identitas',
    number: '02',
    shortLabel: '2. Identitas',
    title: 'Identitas Tamu',
    description: 'Lengkapi data diri tamu dengan jelas dan benar.',
    requiredKeys: ['nama', 'jabatan', 'instansi', 'alamat'],
  },
  {
    id: 'bagian-kunjungan',
    number: '03',
    shortLabel: '3. Kunjungan',
    title: 'Detail Kunjungan',
    description: 'Jelaskan keperluan dan pihak pesantren yang menemui.',
    requiredKeys: ['maksud', 'diterimaOleh'],
  },
  {
    id: 'bagian-catatan',
    number: '04',
    shortLabel: '4. Catatan',
    title: 'Kesan dan Pesan',
    description: 'Kolom apresiasi atau masukan bagi Pondok Pesantren Ash-Shalihin.',
    requiredKeys: [],
  },
]

const REQUIRED_LABELS: Record<RequiredGuestField, string> = {
  hari: 'Hari kedatangan wajib diisi.',
  tanggal: 'Tanggal kedatangan wajib dipilih.',
  jam: 'Jam kedatangan wajib diisi.',
  nama: 'Nama lengkap tamu wajib diisi.',
  jabatan: 'Jabatan wajib diisi (tulis Wali Santri atau Tamu Umum jika tidak ada jabatan khusus).',
  alamat: 'Alamat lengkap wajib diisi.',
  instansi: 'Instansi atau departemen wajib diisi (tulis Pribadi jika perorangan).',
  maksud: 'Maksud kedatangan wajib dijelaskan singkat.',
  diterimaOleh: 'Nama pihak yang menerima tamu wajib diisi.',
}

export function validateGuestForm(data: GuestFormData): GuestFormErrors {
  const errors: GuestFormErrors = {}

  for (const field of REQUIRED_FIELDS) {
    if (!data[field].trim()) {
      errors[field] = REQUIRED_LABELS[field]
    }
  }

  if (data.nama.trim().length > 0 && data.nama.trim().length < 2) {
    errors.nama = 'Nama lengkap minimal terdiri dari 2 karakter.'
  }

  if (data.alamat.trim().length > 0 && data.alamat.trim().length < 5) {
    errors.alamat = 'Mohon tuliskan alamat yang lebih jelas (minimal 5 karakter).'
  }

  if (data.maksud.trim().length > 0 && data.maksud.trim().length < 4) {
    errors.maksud = 'Mohon tuliskan maksud kedatangan minimal 4 karakter.'
  }

  return errors
}

export function countCompletedRequired(data: GuestFormData): number {
  return REQUIRED_FIELDS.filter((key) => data[key].trim().length > 0).length
}

export function isSectionComplete(
  section: FormSectionMeta,
  data: GuestFormData,
): boolean {
  if (section.requiredKeys.length === 0) {
    return data.kesanPesan.trim().length > 0
  }
  return section.requiredKeys.every((key) => data[key].trim().length > 0)
}
