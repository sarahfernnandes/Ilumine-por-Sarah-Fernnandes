// Regras do Método Ilumine: pilares, semanas, pontos de luz, níveis, sequência,
// selos, evidências e status. Usado pelo app, pelo painel e pelas funções.
import { dataSP, diasEntre, somarDias } from './datas.ts'

interface CheckinBase { date: string; practice_done: boolean; energy: number }
interface RegistroBase { created_at: string; reaction_size: number; used_script: boolean }

export const TOTAL_SEMANAS = 8
/** Depois das 8 semanas vêm 30 dias de suporte (Continuidade). */
export const DIAS_CONTINUIDADE = 30

export const PILARES = [
  { nome: 'Iluminar', semanas: [1, 2], resumo: 'Consciência, clareza e autorresponsabilidade.', frase: 'Ela reconhece onde está, compreende o que a limita e escolhe a direção que deseja seguir.' },
  { nome: 'Ancorar', semanas: [3, 4, 5, 6], resumo: 'Transformar consciência em experiência, na vida real.', frase: 'Ela ensaia o novo, experimenta o novo e começa a viver o novo.' },
  { nome: 'Sustentar', semanas: [7, 8], resumo: 'Autonomia, diálogo interno e evidências.', frase: 'Ela não precisa voltar a ser quem era diante de cada dificuldade.' },
] as const

export function pilarDaSemana(semana: number): string {
  return PILARES.find((e) => (e.semanas as readonly number[]).includes(semana))?.nome ?? PILARES[2].nome
}

/** Semana do método em que um dia cai (sem limite). */
export function semanaDoDia(inicio: string, dia: string): number {
  return Math.floor(diasEntre(inicio, dia) / 7) + 1
}

/** Semana atual: entre 1 e 8. */
export function semanaAtual(inicio: string, hoje: string): number {
  return Math.min(TOTAL_SEMANAS, Math.max(1, semanaDoDia(inicio, hoje)))
}

/** Já terminou as 8 semanas e está nos 30 dias de suporte (ou depois). */
export function emContinuidade(inicio: string, hoje: string): boolean {
  return diasEntre(inicio, hoje) >= TOTAL_SEMANAS * 7
}

/** Dias restantes dos 30 dias de suporte (0 quando acabou). */
export function diasDeSuporteRestantes(inicio: string, hoje: string): number {
  return Math.max(0, TOTAL_SEMANAS * 7 + DIAS_CONTINUIDADE - diasEntre(inicio, hoje))
}

// ---------- Pontos de luz e níveis ----------
export const XP = { checkin: 10, pratica: 10, registro: 5, evidencia: 20 }

export function calcularXP(checkins: CheckinBase[], registros: RegistroBase[]): number {
  let total = 0
  for (const c of checkins) total += XP.checkin + (c.practice_done ? XP.pratica : 0)
  for (const r of registros) total += XP.registro + (r.used_script ? XP.evidencia : 0)
  return total
}

export const NIVEIS = [
  { nome: 'Faísca', min: 0 },
  { nome: 'Vela', min: 200 },
  { nome: 'Lamparina', min: 600 },
  { nome: 'Farol', min: 1200 },
] as const

export function nivelDoXP(xp: number) {
  let i = 0
  for (let n = 0; n < NIVEIS.length; n++) if (xp >= NIVEIS[n].min) i = n
  const atual = NIVEIS[i]
  const proximo = NIVEIS[i + 1] ?? null
  const progresso = proximo ? (xp - atual.min) / (proximo.min - atual.min) : 1
  return { indice: i, nome: atual.nome, min: atual.min, proximo, progresso }
}

// ---------- Sequência ----------
/** Dias seguidos com check-in, terminando hoje ou ontem. */
export function calcularSequencia(datasCheckin: string[], hoje: string): number {
  const dias = new Set(datasCheckin)
  let dia = dias.has(hoje) ? hoje : somarDias(hoje, -1)
  let n = 0
  while (dias.has(dia)) {
    n++
    dia = somarDias(dia, -1)
  }
  return n
}

// ---------- Evidências por semana ----------
export interface Semanal { automaticas: number[]; evidencias: number[] }

/** Por semana do método: respostas no automático e respostas diferentes (evidências). */
export function registrosPorSemana(inicio: string, registros: RegistroBase[]): Semanal {
  const automaticas = Array<number>(TOTAL_SEMANAS).fill(0)
  const evidencias = Array<number>(TOTAL_SEMANAS).fill(0)
  for (const r of registros) {
    const s = semanaDoDia(inicio, dataSP(r.created_at))
    if (s < 1 || s > TOTAL_SEMANAS) continue
    if (r.used_script) evidencias[s - 1]++
    else automaticas[s - 1]++
  }
  return { automaticas, evidencias }
}

// ---------- Selos ----------
export const SELOS = [
  { code: 'primeiro_passo', nome: 'Primeiro passo', descricao: 'Fez o primeiro check-in', icone: '🌱' },
  { code: 'sete_dias', nome: '7 dias seguidos', descricao: 'Uma semana inteira de check-ins', icone: '🔥' },
  { code: 'primeira_evidencia', nome: 'Primeira evidência', descricao: 'Experimentou uma resposta diferente', icone: '✨' },
  { code: 'evidencias_5', nome: '5 evidências', descricao: 'Cinco respostas diferentes na vida real', icone: '🧭' },
  { code: 'etapa_1', nome: 'Iluminar concluído', descricao: 'Reconheceu onde está e para onde quer ir', icone: '🕯️' },
  { code: 'etapa_2', nome: 'Ancorar concluído', descricao: 'Ensaiou e experimentou o novo', icone: '⚓' },
  { code: 'etapa_3', nome: 'Sustentar concluído', descricao: 'Reuniu as provas da própria mudança', icone: '⛰️' },
  { code: 'abaixo_partida', nome: 'Abaixo do ponto de partida', descricao: 'Uma semana com menos respostas no automático', icone: '🌅' },
] as const

export function nomeDoSelo(code: string): string {
  return SELOS.find((s) => s.code === code)?.nome ?? code
}

// ---------- Check-ins ----------
/** Dias inteiros já passados sem check-in (o dia de hoje ainda não conta). */
export function diasSemCheckin(ultimoCheckin: string | null, inicio: string, hoje: string): number {
  if (ultimoCheckin) return Math.max(0, diasEntre(ultimoCheckin, hoje) - 1)
  return Math.max(0, diasEntre(inicio, hoje))
}

// ---------- Status no painel ----------
export type Cor = 'vermelho' | 'amarelo' | 'verde'

export function statusDaPaciente(args: {
  inicio: string
  hoje: string
  pontoDePartida: number | null
  checkins: CheckinBase[]
  registros: RegistroBase[]
  alertaUrgenteNaoLido: boolean
}): { cor: Cor; motivos: string[] } {
  const { inicio, hoje, pontoDePartida, checkins, registros, alertaUrgenteNaoLido } = args
  const ordenados = [...checkins].sort((a, b) => b.date.localeCompare(a.date))
  const ultimo = ordenados[0] ?? null
  const semCheckin = diasSemCheckin(ultimo?.date ?? null, inicio, hoje)
  const semana = semanaAtual(inicio, hoje)
  const automaticasNaSemana = registrosPorSemana(inicio, registros).automaticas[semana - 1]

  const vermelho: string[] = []
  if (alertaUrgenteNaoLido) vermelho.push('Alerta não lido')
  if (semCheckin >= 2) vermelho.push(`${semCheckin} dias sem check-in`)
  if (pontoDePartida !== null && diasEntre(inicio, hoje) >= 0 && !emContinuidade(inicio, hoje) && automaticasNaSemana > pontoDePartida)
    vermelho.push('Semana acima do ponto de partida')
  if (vermelho.length) return { cor: 'vermelho', motivos: vermelho }

  const amarelo: string[] = []
  if (semCheckin === 1) amarelo.push('1 dia sem check-in')
  if (ultimo && ultimo.energy <= 2) amarelo.push('Energia baixa')
  if (amarelo.length) return { cor: 'amarelo', motivos: amarelo }

  return { cor: 'verde', motivos: [] }
}
