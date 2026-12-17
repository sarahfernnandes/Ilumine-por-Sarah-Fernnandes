import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { hojeSP } from '../../lib/datas'
import {
  calcularSequencia, calcularXP, diasDeSuporteRestantes, emContinuidade, nivelDoXP, registrosPorSemana, semanaAtual, SELOS,
  type Semanal,
} from '../../lib/progresso'
import type { Registro, Checkin, Configuracoes, Paciente, Recado, Selo, Semana } from '../../lib/tipos'

interface Dados {
  paciente: Paciente | null
  config: Configuracoes | null
  semanas: Semana[]
  checkins: Checkin[]
  registros: Registro[]
  selos: Selo[]
  recado: Recado | null
}

export interface Comemoracao {
  nivel?: string
  selos: string[]
}

interface Contexto extends Dados {
  carregando: boolean
  erro: string
  hoje: string
  semana: number
  xp: number
  nivel: ReturnType<typeof nivelDoXP>
  sequencia: number
  minutosPratica: number
  checkinHoje: Checkin | null
  porSemana: Semanal
  continuidade: boolean
  diasDeSuporte: number
  recarregar: () => Promise<Dados | null>
  /** Executa uma gravação, recarrega e mostra comemoração se ganhou selo ou subiu de nível. */
  salvar: (acao: () => Promise<void>) => Promise<void>
  comemoracao: Comemoracao | null
  fecharComemoracao: () => void
}

const Ctx = createContext<Contexto | null>(null)

const vazio: Dados = { paciente: null, config: null, semanas: [], checkins: [], registros: [], selos: [], recado: null }

export function DadosPacienteProvider({ children }: { children: ReactNode }) {
  const { sessao } = useAuth()
  const id = sessao?.user.id
  const [dados, setDados] = useState<Dados>(vazio)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [comemoracao, setComemoracao] = useState<Comemoracao | null>(null)

  const recarregar = useCallback(async (): Promise<Dados | null> => {
    if (!id) return null
    const [p, c, s, ch, b, se, r] = await Promise.all([
      supabase.from('patients').select('*').eq('id', id).maybeSingle(),
      supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('weeks').select('*').order('number'),
      supabase.from('checkins').select('*').eq('patient_id', id).order('date', { ascending: false }),
      supabase.from('fights').select('*').eq('patient_id', id).order('created_at', { ascending: false }),
      supabase.from('badges').select('*').eq('patient_id', id),
      supabase.from('weekly_messages').select('*').eq('patient_id', id).order('created_at', { ascending: false }).limit(1),
    ])
    const falha = [p, c, s, ch, b, se, r].find((x) => x.error)
    if (falha) {
      setErro('Não conseguimos carregar seus dados. Confira a internet e tente de novo.')
      setCarregando(false)
      return null
    }
    const novo: Dados = {
      paciente: p.data as Paciente | null,
      config: c.data as Configuracoes | null,
      semanas: (s.data ?? []) as Semana[],
      checkins: (ch.data ?? []) as Checkin[],
      registros: (b.data ?? []) as Registro[],
      selos: (se.data ?? []) as Selo[],
      recado: ((r.data ?? [])[0] as Recado | undefined) ?? null,
    }
    setErro('')
    setDados(novo)
    setCarregando(false)
    return novo
  }, [id])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const hoje = hojeSP()
  const derivados = useMemo(() => {
    const xp = calcularXP(dados.checkins, dados.registros)
    const inicio = dados.paciente?.start_date ?? hoje
    return {
      xp,
      nivel: nivelDoXP(xp),
      semana: semanaAtual(inicio, hoje),
      sequencia: calcularSequencia(dados.checkins.map((c) => c.date), hoje),
      minutosPratica: dados.paciente?.practice_minutes ?? dados.config?.default_practice_minutes ?? 5,
      checkinHoje: dados.checkins.find((c) => c.date === hoje) ?? null,
      porSemana: registrosPorSemana(inicio, dados.registros),
      continuidade: emContinuidade(inicio, hoje),
      diasDeSuporte: diasDeSuporteRestantes(inicio, hoje),
    }
  }, [dados, hoje])

  const salvar = useCallback(async (acao: () => Promise<void>) => {
    const nivelAntes = nivelDoXP(calcularXP(dados.checkins, dados.registros)).indice
    const selosAntes = new Set(dados.selos.map((s) => s.code))
    await acao()
    const novo = await recarregar()
    if (!novo) return
    const nivelDepois = nivelDoXP(calcularXP(novo.checkins, novo.registros))
    const novosSelos = novo.selos.map((s) => s.code).filter((c) => !selosAntes.has(c))
    const ordem = SELOS.map((s) => s.code) as string[]
    novosSelos.sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b))
    if (nivelDepois.indice > nivelAntes || novosSelos.length) {
      setComemoracao({ nivel: nivelDepois.indice > nivelAntes ? nivelDepois.nome : undefined, selos: novosSelos })
    }
  }, [dados, recarregar])

  const valor: Contexto = {
    ...dados,
    ...derivados,
    carregando,
    erro,
    hoje,
    recarregar,
    salvar,
    comemoracao,
    fecharComemoracao: () => setComemoracao(null),
  }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function usePaciente() {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePaciente fora do provider')
  return v
}
