import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { chamarFuncao } from '../../lib/api'
import { usePainel } from './AreaPainel'
import { CORES } from './Lista'
import { TIPOS_URGENTES, textoDoAlerta } from '../../lib/alertas'
import { formatarDataHora, formatarDia, hojeSP } from '../../lib/datas'
import {
  calcularSequencia, calcularXP, emContinuidade, nivelDoXP, pilarDaSemana, registrosPorSemana, semanaAtual, statusDaPaciente, TOTAL_SEMANAS,
} from '../../lib/progresso'
import { rotuloOnde, rotuloResposta } from '../../lib/registro'
import type { Registro, Checkin, Configuracoes, Nota, Paciente, Recado, Selo } from '../../lib/tipos'
import GraficoEvolucao from '../../components/GraficoEvolucao'
import Selos from '../../components/Selos'
import { Aviso, Carregando, Modal } from '../../components/ui'

const TAMANHO: Record<string, string> = { pequena: 'Pequena', media: 'Média', grande: 'Grande' }

interface DadosFicha {
  paciente: Paciente
  config: Configuracoes | null
  checkins: Checkin[]
  registros: Registro[]
  recados: Recado[]
  notas: Nota[]
  selos: Selo[]
}

export default function Ficha() {
  const { id } = useParams()
  const painel = usePainel()
  const [dados, setDados] = useState<DadosFicha | null | 'nao-encontrada'>(null)

  const carregar = useCallback(async () => {
    const [p, c, ch, b, r, n, s] = await Promise.all([
      supabase.from('patients').select('*').eq('id', id!).maybeSingle(),
      supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('checkins').select('*').eq('patient_id', id!).order('date', { ascending: false }),
      supabase.from('fights').select('*').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('weekly_messages').select('*').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('private_notes').select('*').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('badges').select('*').eq('patient_id', id!),
    ])
    if (!p.data) return setDados('nao-encontrada')
    setDados({
      paciente: p.data as Paciente,
      config: c.data as Configuracoes | null,
      checkins: (ch.data ?? []) as Checkin[],
      registros: (b.data ?? []) as Registro[],
      recados: (r.data ?? []) as Recado[],
      notas: (n.data ?? []) as Nota[],
      selos: (s.data ?? []) as Selo[],
    })
  }, [id])

  useEffect(() => { carregar() }, [carregar])

  if (dados === null) return <Carregando />
  if (dados === 'nao-encontrada')
    return (
      <div className="cartao text-center">
        <p>Paciente não encontrada.</p>
        <Link to="/painel" className="btn-texto mt-2">Voltar para a lista</Link>
      </div>
    )

  const { paciente: p, checkins, registros } = dados
  const hoje = hojeSP()
  const semana = semanaAtual(p.start_date, hoje)
  const alertasDela = painel.alertas.filter((a) => a.patient_id === p.id)
  const status = statusDaPaciente({
    inicio: p.start_date, hoje, pontoDePartida: p.baseline_small_fights, checkins, registros,
    alertaUrgenteNaoLido: alertasDela.some((a) => TIPOS_URGENTES.includes(a.type)),
  })
  const xp = calcularXP(checkins, registros)
  const continuidade = emContinuidade(p.start_date, hoje)
  const primeiroNome = p.name.split(' ')[0]

  return (
    <div className="space-y-5">
      <Link to="/painel" className="text-sm text-suave hover:text-texto">‹ Pacientes</Link>

      {alertasDela.length > 0 && (
        <section className="cartao border-vermelho/40 bg-vermelho/5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Alertas não lidos</h2>
            <button className="btn-texto text-sm" onClick={() => painel.marcarLido(alertasDela.map((a) => a.id))}>Marcar como lidos</button>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {alertasDela.map((a) => (
              <li key={a.id}>• {textoDoAlerta(a.type, primeiroNome)} <span className="text-suave">· {formatarDataHora(a.created_at)}</span></li>
            ))}
          </ul>
        </section>
      )}

      <header className="cartao">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold">{p.name}</h1>
            <p className="text-sm text-suave">{p.email} · início em {formatarDia(p.start_date, { day: '2-digit', month: 'long', year: 'numeric' })}</p>
            {p.archived && <p className="mt-1 text-sm font-medium text-ambar-forte">Arquivada</p>}
          </div>
          <span className="flex items-center gap-2 rounded-full border border-linha px-3 py-1 text-sm">
            <span className={`h-2.5 w-2.5 rounded-full ${CORES[status.cor].ponto}`} aria-hidden="true" />
            {CORES[status.cor].rotulo}
          </span>
        </div>
        {status.motivos.length > 0 && <p className="mt-2 text-sm font-medium">{status.motivos.join(' · ')}</p>}
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <Info rotulo="Semana" valor={continuidade ? 'Concluídas' : `${semana} de ${TOTAL_SEMANAS}`} />
          <Info rotulo="Pilar" valor={continuidade ? 'Continuidade' : pilarDaSemana(semana)} />
          <Info rotulo="Sequência" valor={`${calcularSequencia(checkins.map((c) => c.date), hoje)} dias`} />
          <Info rotulo="Nível" valor={`${nivelDoXP(xp).nome} · ${xp} pts`} />
        </dl>
        {p.transformation_goal && (
          <p className="mt-4 rounded-2xl border border-ambar/40 p-3 text-sm"><span className="text-suave">Transformação desejada: </span>{p.transformation_goal}</p>
        )}
        <p className="mt-3 text-sm text-suave">{p.consent_at ? `Termo aceito em ${formatarDataHora(p.consent_at)}` : 'Ainda não aceitou o termo (não entrou no app).'}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="cartao">
          <GraficoEvolucao porSemana={registrosPorSemana(p.start_date, registros)} pontoDePartida={p.baseline_small_fights} semanaAtual={semana} daTerapeuta />
        </section>
        <Ajustes paciente={p} padrao={dados.config?.default_practice_minutes ?? 5} aoSalvar={carregar} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RecadoDaSemana paciente={p} semana={semana} recados={dados.recados} aoSalvar={carregar} />
        <NotasPrivadas paciente={p} notas={dados.notas} aoSalvar={carregar} />
      </div>

      <section className="cartao">
        <h2 className="mb-3 text-xl font-semibold">Selos</h2>
        <Selos ganhos={dados.selos.map((s) => s.code)} />
      </section>

      <section className="cartao">
        <h2 className="text-xl font-semibold">Check-ins</h2>
        {checkins.length === 0 ? <p className="mt-2 text-sm text-suave">Nenhum check-in ainda.</p> : (
          <div className="mt-3 max-h-96 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-cartao text-suave">
                <tr><th className="py-2 pr-3 font-medium">Dia</th><th className="pr-3 font-medium">Prática</th><th className="pr-3 font-medium">Desconforto</th><th className="font-medium">Energia</th></tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {checkins.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 pr-3">{formatarDia(c.date, { weekday: 'short', day: '2-digit', month: 'short' })}</td>
                    <td className="pr-3">{c.practice_done ? 'Sim' : 'Não'}</td>
                    <td className="pr-3">{c.had_fight ? 'Sim' : 'Não'}</td>
                    <td className={c.energy <= 2 ? 'font-semibold text-vermelho' : ''}>{c.energy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="cartao">
        <h2 className="text-xl font-semibold">Desconfortos registrados</h2>
        <p className="text-sm text-suave">
          {(() => {
            const n = registros.filter((r) => r.used_script).length
            return `${n} ${n === 1 ? 'evidência' : 'evidências'} de resposta diferente em ${registros.length} ${registros.length === 1 ? 'registro' : 'registros'}.`
          })()}
        </p>
        {registros.length === 0 ? <p className="mt-2 text-sm text-suave">Nenhum registro ainda.</p> : (
          <ul className="mt-3 space-y-3">
            {registros.map((b) => (
              <li key={b.id} className={`rounded-2xl border p-4 text-sm ${b.used_script ? 'border-ambar/50' : 'border-linha'}`}>
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="font-semibold">{rotuloOnde(b.with_whom)} · {formatarDataHora(b.created_at)}</p>
                  <p>
                    {b.situation_size && <>Situação <strong>{TAMANHO[b.situation_size]}</strong> · </>}
                    Intensidade <strong className={b.reaction_size >= 4 ? 'text-vermelho' : ''}>{b.reaction_size}</strong>
                  </p>
                </div>
                {b.what_happened && <p className="mt-1">{b.what_happened}</p>}
                {(b.emotion || b.body_signal) && (
                  <p className="mt-1 text-suave">
                    {b.emotion && <>Sentiu: {b.emotion}</>}{b.emotion && b.body_signal && ' · '}{b.body_signal && <>No corpo: {b.body_signal}</>}
                  </p>
                )}
                {b.first_thought && <p className="mt-1 text-suave">Pensamento: “{b.first_thought}”</p>}
                {b.automatic_response && <p className="mt-1 text-suave">Resposta automática: {rotuloResposta(b.automatic_response).toLowerCase()}</p>}
                <p className="mt-1">
                  {b.used_script ? <strong className="text-ambar-forte">✨ Experimentou uma resposta diferente</strong> : <span className="text-suave">Ainda no automático</span>}
                  {b.new_action && <>: {b.new_action}</>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ZonaDeCuidado paciente={p} aoMudar={async () => { await carregar(); await painel.recarregar() }} />
    </div>
  )
}

function Info({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-ambar-claro/60 p-3">
      <dt className="text-xs text-suave">{rotulo}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  )
}

function Ajustes({ paciente, padrao, aoSalvar }: { paciente: Paciente; padrao: number; aoSalvar: () => Promise<void> }) {
  const [meta, setMeta] = useState(paciente.transformation_goal ?? '')
  const [partida, setPartida] = useState(paciente.baseline_small_fights?.toString() ?? '')
  const [minutos, setMinutos] = useState(paciente.practice_minutes?.toString() ?? '')
  const [estado, setEstado] = useState<'' | 'salvando' | 'ok' | 'erro'>('')

  async function salvar() {
    setEstado('salvando')
    const { error } = await supabase.from('patients').update({
      transformation_goal: meta.trim() || null,
      baseline_small_fights: partida === '' ? null : Math.max(0, parseInt(partida, 10)),
      practice_minutes: minutos === '' ? null : Math.min(120, Math.max(1, parseInt(minutos, 10))),
    }).eq('id', paciente.id)
    setEstado(error ? 'erro' : 'ok')
    if (!error) await aoSalvar()
  }

  return (
    <section className="cartao space-y-4">
      <h2 className="text-xl font-semibold">Ajustes desta paciente</h2>
      <div>
        <label className="rotulo" htmlFor="meta">Transformação desejada</label>
        <textarea id="meta" className="campo min-h-20" placeholder="Ex.: conseguir me posicionar no meu relacionamento sem explodir nem me calar"
          value={meta} onChange={(e) => { setMeta(e.target.value); setEstado('') }} />
        <p className="mt-1 text-xs text-suave">Aparece no início do app dela como “Minha transformação”.</p>
      </div>
      <div>
        <label className="rotulo" htmlFor="partida">Ponto de partida (respostas no automático por semana)</label>
        <input id="partida" type="number" min={0} inputMode="numeric" className="campo" placeholder="Ainda não definido"
          value={partida} onChange={(e) => { setPartida(e.target.value); setEstado('') }} />
      </div>
      <div>
        <label className="rotulo" htmlFor="minutos">Duração da prática (minutos)</label>
        <input id="minutos" type="number" min={1} max={120} inputMode="numeric" className="campo" placeholder={`Padrão: ${padrao} minutos`}
          value={minutos} onChange={(e) => { setMinutos(e.target.value); setEstado('') }} />
        <p className="mt-1 text-xs text-suave">Deixe em branco para usar o padrão.</p>
      </div>
      {estado === 'ok' && <Aviso tipo="ok">Salvo.</Aviso>}
      {estado === 'erro' && <Aviso>Não foi possível salvar. Tente de novo.</Aviso>}
      <button className="btn-principal" onClick={salvar} disabled={estado === 'salvando'}>{estado === 'salvando' ? 'Salvando…' : 'Salvar ajustes'}</button>
    </section>
  )
}

function RecadoDaSemana({ paciente, semana, recados, aoSalvar }: { paciente: Paciente; semana: number; recados: Recado[]; aoSalvar: () => Promise<void> }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<'' | 'salvando' | 'erro'>('')

  async function enviar() {
    if (!texto.trim()) return
    setEstado('salvando')
    const { error } = await supabase.from('weekly_messages').insert({ patient_id: paciente.id, week: semana, text: texto.trim() })
    if (error) return setEstado('erro')
    setTexto('')
    setEstado('')
    await aoSalvar()
  }

  return (
    <section className="cartao space-y-3">
      <h2 className="text-xl font-semibold">Recado da semana</h2>
      <p className="text-sm text-suave">Aparece no início do app dela. O mais recente fica em destaque.</p>
      <textarea className="campo min-h-28" placeholder={`Um recado para ${paciente.name.split(' ')[0]} na semana ${semana}…`}
        value={texto} onChange={(e) => setTexto(e.target.value)} />
      {estado === 'erro' && <Aviso>Não foi possível enviar. Tente de novo.</Aviso>}
      <button className="btn-principal" onClick={enviar} disabled={!texto.trim() || estado === 'salvando'}>
        {estado === 'salvando' ? 'Enviando…' : 'Enviar recado'}
      </button>
      {recados.length > 0 && (
        <ul className="max-h-64 space-y-2 overflow-auto border-t border-linha pt-3 text-sm">
          {recados.map((r, i) => (
            <li key={r.id} className={i === 0 ? '' : 'text-suave'}>
              <p className="text-xs text-suave">Semana {r.week} · {formatarDataHora(r.created_at)}{i === 0 && ' · visível agora'}</p>
              <p className="whitespace-pre-line">{r.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NotasPrivadas({ paciente, notas, aoSalvar }: { paciente: Paciente; notas: Nota[]; aoSalvar: () => Promise<void> }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<'' | 'salvando' | 'erro'>('')

  async function salvar() {
    if (!texto.trim()) return
    setEstado('salvando')
    const { error } = await supabase.from('private_notes').insert({ patient_id: paciente.id, text: texto.trim() })
    if (error) return setEstado('erro')
    setTexto('')
    setEstado('')
    await aoSalvar()
  }

  return (
    <section className="cartao space-y-3">
      <h2 className="text-xl font-semibold">Notas privadas</h2>
      <p className="text-sm text-suave">🔒 Só você vê. A paciente nunca tem acesso.</p>
      <textarea className="campo min-h-28" placeholder="Anotações da sessão…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      {estado === 'erro' && <Aviso>Não foi possível salvar. Tente de novo.</Aviso>}
      <button className="btn-principal" onClick={salvar} disabled={!texto.trim() || estado === 'salvando'}>
        {estado === 'salvando' ? 'Salvando…' : 'Salvar nota'}
      </button>
      {notas.length > 0 && (
        <ul className="max-h-64 space-y-3 overflow-auto border-t border-linha pt-3 text-sm">
          {notas.map((n) => (
            <li key={n.id}>
              <p className="text-xs text-suave">{formatarDataHora(n.created_at)}</p>
              <p className="whitespace-pre-line">{n.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ZonaDeCuidado({ paciente, aoMudar }: { paciente: Paciente; aoMudar: () => Promise<void> }) {
  const navegar = useNavigate()
  const [confirmarExclusao, setConfirmarExclusao] = useState(false)
  const [confirmarArquivo, setConfirmarArquivo] = useState(false)
  const [digitado, setDigitado] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const primeiroNome = paciente.name.split(' ')[0]

  async function alternarArquivo() {
    setOcupado(true)
    const { error } = await supabase.from('patients').update({ archived: !paciente.archived }).eq('id', paciente.id)
    setOcupado(false)
    setConfirmarArquivo(false)
    if (error) return setErro('Não foi possível alterar agora.')
    await aoMudar()
  }

  async function excluir() {
    setOcupado(true)
    setErro('')
    try {
      await chamarFuncao('excluir-paciente', { patient_id: paciente.id })
      await aoMudar()
      navegar('/painel')
    } catch (e) {
      setErro((e as Error).message)
      setOcupado(false)
    }
  }

  return (
    <section className="cartao space-y-3">
      <h2 className="text-xl font-semibold">Arquivar ou excluir</h2>
      <p className="text-sm text-suave">Arquivar tira da lista e bloqueia o app dela, mas guarda tudo. Excluir apaga a conta e todos os dados para sempre.</p>
      {erro && <Aviso>{erro}</Aviso>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-secundario" onClick={() => setConfirmarArquivo(true)} disabled={ocupado}>
          {paciente.archived ? 'Reativar paciente' : 'Arquivar paciente'}
        </button>
        <button className="btn-secundario border-vermelho/50 text-vermelho" onClick={() => setConfirmarExclusao(true)} disabled={ocupado}>
          Excluir com todos os dados
        </button>
      </div>

      <Modal aberto={confirmarArquivo} aoFechar={() => setConfirmarArquivo(false)} titulo="Confirmar">
        <h3 className="text-xl font-semibold">{paciente.archived ? `Reativar ${primeiroNome}?` : `Arquivar ${primeiroNome}?`}</h3>
        <p className="mt-2 text-sm text-suave">
          {paciente.archived ? 'Ela volta para a lista e pode usar o app de novo.' : 'Ela sai da lista e não consegue mais usar o app. Os dados ficam guardados e você pode reativar depois.'}
        </p>
        <div className="mt-5 flex gap-2">
          <button className="btn-principal flex-1" onClick={alternarArquivo} disabled={ocupado}>{paciente.archived ? 'Reativar' : 'Arquivar'}</button>
          <button className="btn-secundario flex-1" onClick={() => setConfirmarArquivo(false)}>Cancelar</button>
        </div>
      </Modal>

      <Modal aberto={confirmarExclusao} aoFechar={() => { setConfirmarExclusao(false); setDigitado('') }} titulo="Confirmar exclusão">
        <h3 className="text-xl font-semibold text-vermelho">Excluir {paciente.name}?</h3>
        <p className="mt-2 text-sm">Isso apaga a conta, check-ins, registros, recados, notas, selos e alertas. <strong>Não dá para desfazer.</strong></p>
        <label className="rotulo mt-4" htmlFor="confirmar">Para confirmar, digite <strong>EXCLUIR</strong></label>
        <input id="confirmar" className="campo" value={digitado} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" />
        {erro && <div className="mt-3"><Aviso>{erro}</Aviso></div>}
        <div className="mt-5 flex gap-2">
          <button className="btn-perigo flex-1" onClick={excluir} disabled={digitado.trim().toUpperCase() !== 'EXCLUIR' || ocupado}>
            {ocupado ? 'Excluindo…' : 'Excluir para sempre'}
          </button>
          <button className="btn-secundario flex-1" onClick={() => { setConfirmarExclusao(false); setDigitado('') }}>Cancelar</button>
        </div>
      </Modal>
    </section>
  )
}
