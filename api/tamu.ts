import type { VercelRequest, VercelResponse } from '@vercel/node'
import { JWT } from 'google-auth-library'

interface GuestPayload {
  hari: string
  tanggal: string
  jam: string
  nama: string
  jabatan: string
  alamat: string
  instansi: string
  maksud: string
  kesanPesan?: string
  diterimaOleh: string
  keterangan?: string
}

const SHEET_HEADERS = [
  'Hari',
  'Tanggal',
  'Jam',
  'Nama',
  'Jabatan',
  'Alamat',
  'Instansi / Departemen',
  'Maksud Kedatangan',
  'Kesan dan Pesan',
  'Diterima Oleh',
  'Keterangan',
  'Timestamp Server',
] as const

const REQUIRED_FIELDS: Array<{
  key: keyof GuestPayload
  label: string
  minLen?: number
  maxLen: number
}> = [
  { key: 'hari', label: 'Hari', maxLen: 30 },
  { key: 'tanggal', label: 'Tanggal', maxLen: 30 },
  { key: 'jam', label: 'Jam Kedatangan', maxLen: 20 },
  { key: 'nama', label: 'Nama Lengkap', minLen: 2, maxLen: 120 },
  { key: 'jabatan', label: 'Jabatan', maxLen: 120 },
  { key: 'alamat', label: 'Alamat', minLen: 5, maxLen: 400 },
  { key: 'instansi', label: 'Instansi / Departemen', maxLen: 150 },
  { key: 'maksud', label: 'Maksud Kedatangan', minLen: 4, maxLen: 500 },
  { key: 'diterimaOleh', label: 'Diterima Oleh', maxLen: 120 },
]

function sanitizeSheetCell(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return '-'
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`
  }
  return trimmed
}

function formatDateForSheet(dateStr: string): string {
  const parts = dateStr.trim().split('-')
  if (parts.length !== 3) return dateStr.trim()
  const [year, month, day] = parts
  return `${day}/${month}/${year}`
}

function formatServerTimestamp(): { iso: string; display: string } {
  const now = new Date()
  const display = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    dateStyle: 'full',
    timeStyle: 'medium',
  }).format(now)
  return { iso: now.toISOString(), display: `${display} WITA` }
}

function validatePayload(body: unknown): {
  data?: GuestPayload
  fieldErrors?: Record<string, string>
} {
  if (!body || typeof body !== 'object') {
    return { fieldErrors: { nama: 'Format data formulir tidak valid.' } }
  }

  const raw = body as Record<string, unknown>
  const fieldErrors: Record<string, string> = {}
  const cleaned: Record<string, string> = {}

  for (const field of REQUIRED_FIELDS) {
    const rawValue = raw[field.key]
    const val = typeof rawValue === 'string' ? rawValue.trim() : ''
    if (!val) {
      fieldErrors[field.key] = `${field.label} wajib diisi.`
    } else if (field.minLen && val.length < field.minLen) {
      fieldErrors[field.key] =
        `${field.label} minimal terdiri dari ${field.minLen} karakter.`
    } else if (val.length > field.maxLen) {
      fieldErrors[field.key] =
        `${field.label} maksimal ${field.maxLen} karakter.`
    }
    cleaned[field.key] = val
  }

  const kesanPesan =
    typeof raw.kesanPesan === 'string' ? raw.kesanPesan.trim() : ''
  const keterangan =
    typeof raw.keterangan === 'string' ? raw.keterangan.trim() : ''

  if (kesanPesan.length > 800) {
    fieldErrors.kesanPesan = 'Kesan dan Pesan maksimal 800 karakter.'
  }
  if (keterangan.length > 400) {
    fieldErrors.keterangan = 'Keterangan maksimal 400 karakter.'
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors }
  }

  return {
    data: {
      hari: cleaned.hari,
      tanggal: cleaned.tanggal,
      jam: cleaned.jam,
      nama: cleaned.nama,
      jabatan: cleaned.jabatan,
      alamat: cleaned.alamat,
      instansi: cleaned.instansi,
      maksud: cleaned.maksud,
      kesanPesan,
      diterimaOleh: cleaned.diterimaOleh,
      keterangan,
    },
  }
}

async function getGoogleAccessToken(
  email: string,
  privateKey: string,
): Promise<string> {
  const client = new JWT({
    email,
    key: privateKey.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })

  const { token } = await client.getAccessToken()
  if (!token) {
    throw new Error('Gagal memperoleh token akses Google Sheets.')
  }
  return token
}

async function ensureSheetHeaders(
  sheetId: string,
  sheetName: string,
  accessToken: string,
): Promise<void> {
  const headerRange = `${sheetName}!A1:L1`
  const checkUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(headerRange)}`
  const checkRes = await fetch(checkUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!checkRes.ok) {
    const detail = await checkRes.text()
    throw new Error(`Gagal memeriksa header Google Sheets: ${detail}`)
  }

  const checkJson = (await checkRes.json()) as { values?: string[][] }
  if (checkJson.values && checkJson.values.length > 0) {
    return
  }

  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`
  const updateRes = await fetch(updateUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: [[...SHEET_HEADERS]] }),
  })

  if (!updateRes.ok) {
    const detail = await updateRes.text()
    throw new Error(`Gagal membuat header Google Sheets: ${detail}`)
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({
      ok: false,
      message: 'Metode tidak diizinkan. Gunakan POST.',
    })
  }

  const validation = validatePayload(req.body)
  if (!validation.data) {
    return res.status(400).json({
      ok: false,
      message: 'Mohon periksa kembali kolom yang wajib diisi.',
      fieldErrors: validation.fieldErrors,
    })
  }

  const sheetId = process.env.GOOGLE_SHEET_ID?.trim()
  const sheetName = process.env.GOOGLE_SHEET_NAME?.trim() || 'Sheet1'
  const serviceEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim()
  const privateKey = process.env.GOOGLE_PRIVATE_KEY

  if (!sheetId || !serviceEmail || !privateKey) {
    return res.status(500).json({
      ok: false,
      message:
        'Konfigurasi Google Sheets di server belum lengkap. Hubungi admin sekolah.',
    })
  }

  try {
    const accessToken = await getGoogleAccessToken(serviceEmail, privateKey)
    await ensureSheetHeaders(sheetId, sheetName, accessToken)

    const { iso, display } = formatServerTimestamp()
    const payload = validation.data

    const row = [
      sanitizeSheetCell(payload.hari),
      sanitizeSheetCell(formatDateForSheet(payload.tanggal)),
      sanitizeSheetCell(payload.jam),
      sanitizeSheetCell(payload.nama),
      sanitizeSheetCell(payload.jabatan),
      sanitizeSheetCell(payload.alamat),
      sanitizeSheetCell(payload.instansi),
      sanitizeSheetCell(payload.maksud),
      sanitizeSheetCell(payload.kesanPesan ?? ''),
      sanitizeSheetCell(payload.diterimaOleh),
      sanitizeSheetCell(payload.keterangan ?? ''),
      display,
    ]

    const appendRange = `${sheetName}!A:L`
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`

    const appendRes = await fetch(appendUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [row] }),
    })

    if (!appendRes.ok) {
      const detail = await appendRes.text()
      throw new Error(`Google Sheets API error: ${detail}`)
    }

    return res.status(201).json({
      ok: true,
      mode: 'google-sheets',
      timestampServer: iso,
      formattedDate: display,
      message: 'Data kunjungan berhasil disimpan ke Google Sheets.',
      submitted: payload,
    })
  } catch (error) {
    console.error('Error saving guest entry:', error)
    return res.status(502).json({
      ok: false,
      message:
        'Terjadi kendala saat menyimpan data ke Google Sheets. Silakan coba kirim ulang.',
    })
  }
}
