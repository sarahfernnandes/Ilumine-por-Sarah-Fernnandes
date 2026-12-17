// Datas sempre no fuso de Brasília, no formato AAAA-MM-DD.
const FUSO = 'America/Sao_Paulo'

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function dataSP(momento: Date | string = new Date()): string {
  return formatoDia.format(typeof momento === 'string' ? new Date(momento) : momento)
}

export function hojeSP(): string {
  return dataSP(new Date())
}

function paraUTC(dia: string): number {
  const [a, m, d] = dia.split('-').map(Number)
  return Date.UTC(a, m - 1, d)
}

/** Quantos dias de `de` até `ate` (pode ser negativo). */
export function diasEntre(de: string, ate: string): number {
  return Math.round((paraUTC(ate) - paraUTC(de)) / 86_400_000)
}

export function somarDias(dia: string, n: number): string {
  const d = new Date(paraUTC(dia) + n * 86_400_000)
  return d.toISOString().slice(0, 10)
}

/** 0 = domingo, 1 = segunda ... */
export function diaDaSemana(dia: string): number {
  return new Date(paraUTC(dia)).getUTCDay()
}

export function formatarDia(dia: string, opcoes: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }): string {
  return new Date(paraUTC(dia)).toLocaleDateString('pt-BR', { timeZone: 'UTC', ...opcoes })
}

export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: FUSO,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
