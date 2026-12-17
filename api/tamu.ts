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

function stripWrappingQuotes(raw: string): string {
  let cleaned = raw.trim()
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim()
  }
  return cleaned
}

function normalizeSheetId(raw: string): string {
  const cleaned = stripWrappingQuotes(raw)
  const urlMatch = cleaned.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)
  return urlMatch ? urlMatch[1] : cleaned
}

function normalizePrivateKey(raw: string): string {
  return stripWrappingQuotes(raw)
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
}

function resolveGoogleConfig(): {
  sheetId: string
  sheetName: string
  serviceEmail: string
  privateKey: string
  missingVars: string[]
} {
  const rawSheetId = process.env.GOOGLE_SHEET_ID ?? ''
  const rawSheetName = process.env.GOOGLE_SHEET_NAME ?? 'Sheet1'
  const rawJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON ?? ''
  let rawEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? ''
  let rawKey = process.env.GOOGLE_PRIVATE_KEY ?? ''

  // Support pasting entire Service Account JSON in GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_PRIVATE_KEY
  const jsonCandidate = stripWrappingQuotes(rawJson || rawKey)
  if (jsonCandidate.startsWith('{')) {
    try {
      const parsed = JSON.parse(jsonCandidate) as {
        client_email?: string
        private_key?: string
      }
      if (parsed.client_email && !rawEmail.trim()) {
        rawEmail = parsed.client_email
      }
      if (parsed.private_key) {
        rawKey = parsed.private_key
      }
    } catch {
      // Fall back to regular string key handling
    }
  }

  const sheetId = normalizeSheetId(rawSheetId)
  const sheetName = stripWrappingQuotes(rawSheetName) || 'Sheet1'
  const serviceEmail = stripWrappingQuotes(rawEmail)
  const privateKey = normalizePrivateKey(rawKey)

  const missingVars: string[] = []
  if (!sheetId) missingVars.push('GOOGLE_SHEET_ID')
  if (!serviceEmail) missingVars.push('GOOGLE_SERVICE_ACCOUNT_EMAIL')
  if (!privateKey) missingVars.push('GOOGLE_PRIVATE_KEY')

  return { sheetId, sheetName, serviceEmail, privateKey, missingVars }
}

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

function parseBody(rawBody: unknown): unknown {
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody)
    } catch {
      return null
    }
  }
  if (Buffer.isBuffer(rawBody)) {
    try {
      return JSON.parse(rawBody.toString('utf8'))
    } catch {
      return null
    }
  }
  return rawBody
}

function validatePayload(body: unknown): {
  data?: GuestPayload
  fieldErrors?: Record<string, string>
} {
  const parsed = parseBody(body)
  if (!parsed || typeof parsed !== 'object') {
    return { fieldErrors: { nama: 'Format data formulir tidak valid.' } }
  }

  const raw = parsed as Record<string, unknown>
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

function classifyGoogleError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error)
  if (
    msg.includes('PEM') ||
    msg.includes('DECODER') ||
    msg.includes('OSSL') ||
    msg.includes('invalid_grant')
  ) {
    return 'Format GOOGLE_PRIVATE_KEY atau GOOGLE_SERVICE_ACCOUNT_EMAIL tidak valid. Pastikan seluruh isi private_key disalin tanpa tanda kutip pembungkus.'
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
    return 'Akses Google Sheets ditolak (403). Pastikan file Google Sheets sudah di-Share sebagai Editor ke email Service Account.'
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    return 'Spreadsheet tidak ditemukan (404). Periksa kembali nilai GOOGLE_SHEET_ID.'
  }
  if (msg.includes('Unable to parse range')) {
    return 'Nama tab sheet tidak ditemukan. Periksa GOOGLE_SHEET_NAME (default: Sheet1).'
  }
  return 'Terjadi kendala saat menghubungkan ke Google Sheets. Silakan coba kirim ulang.'
}

async function getGoogleAccessToken(
  email: string,
  privateKey: string,
): Promise<string> {
  const client = new JWT({
    email,
    key: privateKey,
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
    throw new Error(`HTTP ${checkRes.status} memeriksa header: ${detail}`)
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
    throw new Error(`HTTP ${updateRes.status} menulis header: ${detail}`)
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  const config = resolveGoogleConfig()

  // Safe diagnostic endpoint: GET /api/tamu (never returns secret values)
  if (req.method === 'GET') {
    if (config.missingVars.length > 0) {
      return res.status(500).json({
        ok: false,
        configured: false,
        missingVars: config.missingVars,
        message: `Variabel Vercel belum terisi: ${config.missingVars.join(', ')}. Tambahkan di Project Settings > Environment Variables lalu lakukan Redeploy.`,
      })
    }

    try {
      const token = await getGoogleAccessToken(
        config.serviceEmail,
        config.privateKey,
      )
      const checkUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.sheetId)}?fields=properties.title`
      const metaRes = await fetch(checkUrl, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!metaRes.ok) {
        const detail = await metaRes.text()
        throw new Error(`HTTP ${metaRes.status}: ${detail}`)
      }

      const meta = (await metaRes.json()) as { properties?: { title?: string } }
      return res.status(200).json({
        ok: true,
        configured: true,
        sheetTitle: meta.properties?.title ?? 'Terhubung',
        sheetName: config.sheetName,
        message: 'Koneksi Google Sheets aktif dan siap menerima data.',
      })
    } catch (error) {
      return res.status(502).json({
        ok: false,
        configured: true,
        message: classifyGoogleError(error),
      })
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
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

  if (config.missingVars.length > 0) {
    return res.status(500).json({
      ok: false,
      message: `Konfigurasi server belum lengkap (${config.missingVars.join(', ')} belum diisi di Vercel Environment Variables, lalu Redeploy).`,
    })
  }

  try {
    const accessToken = await getGoogleAccessToken(
      config.serviceEmail,
      config.privateKey,
    )
    await ensureSheetHeaders(config.sheetId, config.sheetName, accessToken)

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

    const appendRange = `${config.sheetName}!A:L`
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.sheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`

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
      throw new Error(`HTTP ${appendRes.status} append error: ${detail}`)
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
      message: classifyGoogleError(error),
    })
  }
}
