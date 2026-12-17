// Roda todo dia às 12:00 UTC (9h em Brasília).
// Também mantém o projeto do Supabase ativo (no plano gratuito ele pausa sem uso).
import type { Config } from '@netlify/functions'
import { textoDoAlerta, type Tipo } from '../../src/lib/alertas.ts'
import { dataSP, diaDaSemana, hojeSP, somarDias } from '../../src/lib/datas.ts'
import { diasSemCheckin, emContinuidade } from '../../src/lib/progresso.ts'
import { admin, configuracoes, criarAlerta, enviarPush, primeiroNome, type Configuracoes } from '../lib/servidor'

interface Paciente { id: string; name: string; start_date: string; baseline_small_fights: number | null }

const CHAVE_AVISO: Record<Exclude<Tipo, 'ajuda' | 'reacao5'>, keyof Configuracoes> = {
  sem_checkin: 'notify_no_checkin',
  energia_baixa: 'notify_low_energy',
  semana_acima: 'notify_week_above',
  resumo: 'notify_weekly_summary',
}

async function alertarSeNovo(config: Configuracoes, p: Paciente, tipo: 'sem_checkin' | 'energia_baixa' | 'semana_acima', log: string[]) {
  const criado = await criarAlerta(p.id, tipo)
  if (!criado) return
  log.push(`${tipo}: ${p.name}`)
  if (config[CHAVE_AVISO[tipo]]) {
    await enviarPush({ corpo: textoDoAlerta(tipo, primeiroNome(p.name)), url: `/painel/paciente/${p.id}`, tag: `${tipo}-${p.id}` })
  }
}

export async function verificar(hoje = hojeSP()) {
  const config = await configuracoes()
  const log: string[] = []
  const { data: pacientes, error } = await admin.from('patients')
    .select('id,name,start_date,baseline_small_fights').eq('archived', false).lte('start_date', hoje)
  if (error) throw error

  const segunda = diaDaSemana(hoje) === 1
  const semanaPassada = { de: somarDias(hoje, -7), ate: somarDias(hoje, -1) }
  const linhasResumo: string[] = []

  for (const p of (pacientes ?? []) as Paciente[]) {
    const [{ data: checkins }, { data: alertas }] = await Promise.all([
      admin.from('checkins').select('date,energy').eq('patient_id', p.id).order('date', { ascending: false }).limit(3),
      admin.from('alerts').select('type,alert_date').eq('patient_id', p.id).in('type', ['sem_checkin', 'energia_baixa'])
        .order('alert_date', { ascending: false }).limit(20),
    ])
    const ultimos = checkins ?? []
    const ultimoDia: string | null = ultimos[0]?.date ?? null
    const ultimoAlerta = (tipo: string) => (alertas ?? []).find((a) => a.type === tipo)?.alert_date as string | undefined

    // 2 dias (ou mais) sem check-in: avisa uma vez por ausência
    if (diasSemCheckin(ultimoDia, p.start_date, hoje) >= 2) {
      const ja = ultimoAlerta('sem_checkin')
      if (!ja || ja <= (ultimoDia ?? somarDias(p.start_date, -1))) await alertarSeNovo(config, p, 'sem_checkin', log)
    }

    // Os 3 últimos check-ins com energia 1 ou 2
    if (ultimos.length === 3 && ultimos.every((c) => c.energy <= 2)) {
      const ja = ultimoAlerta('energia_baixa')
      if (!ja || ja < ultimos[0].date) await alertarSeNovo(config, p, 'energia_baixa', log)
    }

    if (segunda) {
      const [{ data: registros }, { count: qtdCheckins }] = await Promise.all([
        admin.from('fights').select('created_at,used_script').eq('patient_id', p.id)
          .gte('created_at', new Date(Date.parse(`${semanaPassada.de}T00:00:00-03:00`)).toISOString())
          .lt('created_at', new Date(Date.parse(`${hoje}T00:00:00-03:00`)).toISOString()),
        admin.from('checkins').select('id', { count: 'exact', head: true }).eq('patient_id', p.id)
          .gte('date', semanaPassada.de).lte('date', semanaPassada.ate),
      ])
      const daSemana = (registros ?? []).filter((r) => {
        const d = dataSP(r.created_at)
        return d >= semanaPassada.de && d <= semanaPassada.ate
      })
      const automaticas = daSemana.filter((r) => !r.used_script).length
      const evidencias = daSemana.length - automaticas
      // Na Continuidade (depois das 8 semanas) não compara mais com o ponto de partida
      if (p.baseline_small_fights !== null && !emContinuidade(p.start_date, semanaPassada.ate) && automaticas > p.baseline_small_fights) {
        await alertarSeNovo(config, p, 'semana_acima', log)
      }
      const partida = p.baseline_small_fights === null ? 'sem ponto de partida' : `ponto de partida ${p.baseline_small_fights}`
      linhasResumo.push(`${p.name}: ${qtdCheckins ?? 0}/7 check-ins, ${evidencias} evidências, ${automaticas} no automático (${partida})`)
    }
  }

  if (segunda) {
    const detalhe = linhasResumo.length ? linhasResumo.join('\n') : 'Nenhuma paciente ativa na semana.'
    const criado = await criarAlerta(null, 'resumo', detalhe)
    if (criado) {
      log.push('resumo')
      if (config.notify_weekly_summary) await enviarPush({ corpo: textoDoAlerta('resumo', ''), url: '/painel', tag: 'resumo' })
    }
  }

  return { hoje, pacientes: pacientes?.length ?? 0, alertas: log }
}

export default async () => {
  try {
    const resultado = await verificar()
    console.log('Verificação diária', JSON.stringify(resultado))
    return new Response(JSON.stringify(resultado), { headers: { 'Content-Type': 'application/json' } })
  } catch (e) {
    console.error('Falha na verificação diária', e)
    return new Response('erro', { status: 500 })
  }
}

export const config: Config = { schedule: '0 12 * * *' }
