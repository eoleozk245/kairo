// Datas da semana (segunda a domingo), sempre no horário do aparelho.
const MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.']
export const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const WEEKDAYS_SHORT = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM']
export const WEEKDAYS_LETTER = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
export const WEEKDAYS_LONG = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

const pad = (n) => String(n).padStart(2, '0')

export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
// 0 = segunda ... 6 = domingo
export const weekdayIndex = (d) => (d.getDay() + 6) % 7
export const mondayOf = (d) => addDays(d, -weekdayIndex(d))
export const formatDay = (d) => `${d.getDate()} de ${MONTHS[d.getMonth()]}`
export const formatRange = (monday) => `Semana de ${formatDay(monday)} a ${formatDay(addDays(monday, 6))}`

// "08:00:00" -> "08:00"
export const hhmm = (t) => String(t).slice(0, 5)
export const minutesOf = (t) => {
  const [h, m] = String(t).split(':')
  return Number(h) * 60 + Number(m)
}
export function formatMinutes(min) {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (h === 0) return `${m}min`
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}
// Horas estudadas, como na tela de Matérias: "38h" (ou minutos quando é pouco)
export function formatHours(seconds) {
  const min = Math.floor(seconds / 60)
  return min < 60 ? `${min}min` : `${Math.floor(min / 60)}h`
}

// Tempo curto para gráficos: "1h50", "3h", "0h45"
export function formatShort(seconds) {
  const min = Math.round(seconds / 60)
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

// "10 dez."
export const shortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`
export const parseDate = (iso) => new Date(`${iso}T00:00:00`)
export const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0)
export const daysOfMonth = (d) => Array.from({ length: endOfMonth(d).getDate() }, (_, i) => isoDate(new Date(d.getFullYear(), d.getMonth(), i + 1)))
