const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function getIndonesianDayName(dateStr: string): string {
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return INDONESIAN_DAYS[new Date().getDay()]
  }
  const [year, month, day] = parts
  const localDate = new Date(year, month - 1, day)
  if (Number.isNaN(localDate.getTime())) {
    return INDONESIAN_DAYS[new Date().getDay()]
  }
  return INDONESIAN_DAYS[localDate.getDay()]
}

export function getCurrentVisitDateTime(): {
  hari: string
  tanggal: string
  jam: string
} {
  const now = new Date()
  const year = now.getFullYear()
  const month = pad2(now.getMonth() + 1)
  const day = pad2(now.getDate())
  const hours = pad2(now.getHours())
  const minutes = pad2(now.getMinutes())
  const tanggal = `${year}-${month}-${day}`

  return {
    hari: INDONESIAN_DAYS[now.getDay()],
    tanggal,
    jam: `${hours}:${minutes}`,
  }
}

export function formatDisplayDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateStr
  }
  const [year, month, day] = parts
  const monthName = INDONESIAN_MONTHS[month - 1]
  if (!monthName) return dateStr
  return `${day} ${monthName} ${year}`
}

export function formatSheetDate(dateStr: string): string {
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  const [year, month, day] = parts
  return `${day}/${month}/${year}`
}
