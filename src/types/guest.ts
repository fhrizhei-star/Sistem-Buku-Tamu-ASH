export interface GuestFormData {
  hari: string
  tanggal: string
  jam: string
  nama: string
  jabatan: string
  alamat: string
  instansi: string
  maksud: string
  kesanPesan: string
  diterimaOleh: string
  keterangan: string
}

export type RequiredGuestField =
  | 'hari'
  | 'tanggal'
  | 'jam'
  | 'nama'
  | 'jabatan'
  | 'alamat'
  | 'instansi'
  | 'maksud'
  | 'diterimaOleh'

export type GuestFormErrors = Partial<Record<keyof GuestFormData, string>>

export interface SubmitSuccessPayload {
  ok: true
  mode: 'google-sheets' | 'local-preview'
  timestampServer: string
  formattedDate: string
  message: string
  submitted: GuestFormData
}

export interface SubmitErrorPayload {
  ok: false
  message: string
  fieldErrors?: GuestFormErrors
}
