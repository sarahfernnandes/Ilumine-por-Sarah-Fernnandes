import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { pilarDaSemana } from '../../lib/progresso'
import type { Configuracoes as Config, Semana } from '../../lib/tipos'
import AtivarNotificacoes from '../../components/AtivarNotificacoes'
import { Aviso, Carregando } from '../../components/ui'

type ChaveAviso = 'notify_help' | 'notify_reaction5' | 'notify_no_checkin' | 'notify_low_energy' | 'notify_week_above' | 'notify_weekly_summary'

const AVISOS: { chave: ChaveAviso; rotulo: string }[] = [
  { chave: 'notify_help', rotulo: 'Paciente pediu ajuda' },
  { chave: 'notify_reaction5', rotulo: 'Desconforto muito intenso (intensidade 5)' },
  { chave: 'notify_no_checkin', rotulo: '2 dias sem check-in' },
  { chave: 'notify_low_energy', rotulo: '3 dias de energia baixa' },
  { chave: 'notify_week_above', rotulo: 'Semana com mais respostas no automático que o ponto de partida' },
  { chave: 'notify_weekly_summary', rotulo: 'Resumo da semana (segundas)' },
]

export default function Configuracoes() {
  const [config, setConfig] = useState<Config | null>(null)
  const [semanas, setSemanas] = useState<Semana[]>([])

  useEffect(() => {
    supabase.from('app_settings').select('*').eq('id', 1).single().then(({ data }) => setConfig(data as Config))
    supabase.from('weeks').select('*').order('number').then(({ data }) => setSemanas((data ?? []) as Semana[]))
  }, [])

  if (!config) return <Carregando />

  async function alternar(chave: ChaveAviso) {
    const novo = { ...config!, [chave]: !config![chave] }
    setConfig(novo)
    const { error } = await supabase.from('app_settings').update({ [chave]: novo[chave] }).eq('id', 1)
    if (error) setConfig(config)
  }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Configurações</h1>

      <AtivarNotificacoes />

      <section className="cartao">
        <h2 className="text-xl font-semibold">Avisos no celular</h2>
        <p className="mb-3 text-sm text-suave">Escolha o que chega como notificação. Tudo continua aparecendo no sininho do painel.</p>
        <ul className="divide-y divide-linha">
          {AVISOS.map((a) => (
            <li key={a.chave} className="flex items-center justify-between gap-3 py-3">
              <span>{a.rotulo}</span>
              <button role="switch" aria-checked={config[a.chave]} aria-label={a.rotulo} onClick={() => alternar(a.chave)}
                className={`relative h-8 w-14 shrink-0 rounded-full transition ${config[a.chave] ? 'bg-ambar' : 'bg-linha'}`}>
                <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${config[a.chave] ? 'left-7' : 'left-1'}`} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <DuracaoPadrao config={config} aoSalvar={setConfig} />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">As 8 semanas</h2>
        <p className="text-sm text-suave">O que você mudar aqui aparece no app de todas as pacientes.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {semanas.map((s) => <EditarSemana key={s.number} semana={s} />)}
        </div>
      </section>
    </div>
  )
}

function DuracaoPadrao({ config, aoSalvar }: { config: Config; aoSalvar: (c: Config) => void }) {
  const [minutos, setMinutos] = useState(String(config.default_practice_minutes))
  const [estado, setEstado] = useState<'' | 'ok' | 'erro'>('')

  async function salvar() {
    const n = Math.min(120, Math.max(1, parseInt(minutos, 10) || 5))
    const { error } = await supabase.from('app_settings').update({ default_practice_minutes: n }).eq('id', 1)
    setEstado(error ? 'erro' : 'ok')
    if (!error) { aoSalvar({ ...config, default_practice_minutes: n }); setMinutos(String(n)) }
  }

  return (
    <section className="cartao space-y-3">
      <h2 className="text-xl font-semibold">Duração padrão da prática</h2>
      <div className="flex items-center gap-3">
        <input type="number" min={1} max={120} inputMode="numeric" className="campo w-28" aria-label="Minutos"
          value={minutos} onChange={(e) => { setMinutos(e.target.value); setEstado('') }} />
        <span className="text-suave">minutos</span>
        <button className="btn-principal ml-auto" onClick={salvar}>Salvar</button>
      </div>
      <p className="text-xs text-suave">Vale para quem não tem uma duração própria definida na ficha.</p>
      {estado === 'ok' && <Aviso tipo="ok">Salvo.</Aviso>}
      {estado === 'erro' && <Aviso>Não foi possível salvar.</Aviso>}
    </section>
  )
}

function EditarSemana({ semana }: { semana: Semana }) {
  const [s, setS] = useState(semana)
  const [estado, setEstado] = useState<'' | 'salvando' | 'ok' | 'erro'>('')
  const mudou = s.title !== semana.title || s.task !== semana.task || s.practice !== semana.practice

  async function salvar() {
    setEstado('salvando')
    const { error } = await supabase.from('weeks').update({ title: s.title.trim(), task: s.task.trim(), practice: s.practice.trim() }).eq('number', s.number)
    setEstado(error ? 'erro' : 'ok')
    if (!error) Object.assign(semana, { title: s.title.trim(), task: s.task.trim(), practice: s.practice.trim() })
  }

  const mudar = (campo: 'title' | 'task' | 'practice') => (e: { target: { value: string } }) => { setS({ ...s, [campo]: e.target.value }); setEstado('') }

  return (
    <div className="cartao space-y-3">
      <p className="text-sm font-medium text-ambar-forte">Semana {s.number} · {pilarDaSemana(s.number)}</p>
      <div>
        <label className="rotulo" htmlFor={`t${s.number}`}>Título</label>
        <input id={`t${s.number}`} className="campo" value={s.title} onChange={mudar('title')} />
      </div>
      <div>
        <label className="rotulo" htmlFor={`ta${s.number}`}>Tarefa</label>
        <textarea id={`ta${s.number}`} className="campo min-h-20" value={s.task} onChange={mudar('task')} />
      </div>
      <div>
        <label className="rotulo" htmlFor={`p${s.number}`}>Prática</label>
        <textarea id={`p${s.number}`} className="campo min-h-24" value={s.practice} onChange={mudar('practice')} />
      </div>
      {estado === 'ok' && <Aviso tipo="ok">Semana {s.number} salva.</Aviso>}
      {estado === 'erro' && <Aviso>Não foi possível salvar.</Aviso>}
      <button className="btn-principal" onClick={salvar} disabled={!mudou || estado === 'salvando' || !s.title.trim()}>
        {estado === 'salvando' ? 'Salvando…' : 'Salvar semana'}
      </button>
    </div>
  )
}
