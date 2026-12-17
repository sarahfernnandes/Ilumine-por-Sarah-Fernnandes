import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { usePaciente } from './dados'
import { pilarDaSemana, TOTAL_SEMANAS, XP } from '../../lib/progresso'
import { formatarDataHora } from '../../lib/datas'
import { Aviso, BarraProgresso, Escolha } from '../../components/ui'

export default function Inicio() {
  const p = usePaciente()
  const { sair } = useAuth()
  const primeiroNome = p.paciente!.name.split(' ')[0]
  const semana = p.semanas.find((s) => s.number === p.semana)
  const meta = p.paciente!.transformation_goal?.trim()

  return (
    <div className="space-y-4">
      <section className="surgir">
        <h1 className="text-3xl font-semibold">Olá, {primeiroNome}</h1>
        <div className="cartao mt-4">
          <div className="flex items-baseline justify-between">
            <p>
              <span className="text-sm text-suave">Seu nível</span>
              <span className="block font-titulo text-2xl font-semibold text-ambar-forte">{p.nivel.nome}</span>
            </p>
            <p className="text-right">
              <span className="text-sm text-suave">Sequência</span>
              <span className="block text-xl font-semibold">
                {p.sequencia} {p.sequencia === 1 ? 'dia' : 'dias'} <span aria-hidden="true">🔥</span>
              </span>
            </p>
          </div>
          <div className="mt-3">
            <BarraProgresso valor={p.nivel.progresso} rotulo="Progresso até o próximo nível" />
            <p className="mt-1.5 text-sm text-suave">
              {p.nivel.proximo
                ? `${p.xp} pontos de luz · faltam ${p.nivel.proximo.min - p.xp} para ${p.nivel.proximo.nome}`
                : `${p.xp} pontos de luz · você chegou ao nível mais alto`}
            </p>
          </div>
        </div>
      </section>

      {meta && (
        <section className="cartao border-ambar/40">
          <p className="text-sm font-medium text-suave">Minha transformação</p>
          <p className="mt-1 font-titulo text-lg leading-snug">{meta}</p>
        </section>
      )}

      {p.checkinHoje ? <CheckinFeito energia={p.checkinHoje.energy} /> : <CheckinDeHoje />}

      {p.continuidade ? (
        <section className="cartao">
          <p className="text-sm font-medium text-ambar-forte">
            Continuidade{p.diasDeSuporte > 0 && ` · ${p.diasDeSuporte} ${p.diasDeSuporte === 1 ? 'dia' : 'dias'} de suporte`}
          </p>
          <h2 className="mt-1 text-xl font-semibold">Suas práticas seguem com você</h2>
          <p className="mt-2">
            As 8 semanas terminaram, e a transformação continua. Use os recursos que você desenvolveu e, se perceber um padrão antigo voltando, retome as práticas: um retorno ao antigo não é fracasso.
          </p>
          <div className="mt-4 rounded-2xl bg-ambar-claro p-4">
            <p className="text-sm font-semibold">Prática de {p.minutosPratica} minutos</p>
            <p className="mt-1 text-[15px]">{semana?.practice}</p>
          </div>
        </section>
      ) : semana && (
        <section className="cartao">
          <p className="text-sm font-medium text-ambar-forte">Semana {p.semana} de {TOTAL_SEMANAS} · {pilarDaSemana(p.semana)}</p>
          <h2 className="mt-1 text-xl font-semibold">{semana.title}</h2>
          <p className="mt-2">{semana.task}</p>
          <div className="mt-4 rounded-2xl bg-ambar-claro p-4">
            <p className="text-sm font-semibold">Prática de {p.minutosPratica} minutos</p>
            <p className="mt-1 text-[15px]">{semana.practice}</p>
          </div>
        </section>
      )}

      {p.recado && (
        <section className="cartao border-ambar/40">
          <p className="text-sm font-medium text-suave">Recado da Sarah</p>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{p.recado.text}</p>
          <p className="mt-2 text-xs text-suave">{formatarDataHora(p.recado.created_at)}</p>
        </section>
      )}

      <Link to="/app/registro" className="btn-secundario w-full">Registrar um desconforto</Link>

      <p className="px-2 pt-2 text-center font-titulo text-suave">O obstáculo é o caminho.</p>

      <div className="text-center">
        <button className="btn-texto text-sm text-suave" onClick={sair}>Sair do app</button>
      </div>
    </div>
  )
}

function CheckinFeito({ energia }: { energia: number }) {
  return (
    <section className="cartao flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-verde/15 text-xl text-verde" aria-hidden="true">✓</span>
      <div>
        <p className="font-semibold">Check-in de hoje feito</p>
        <p className="text-sm text-suave">
          {energia <= 2 ? 'Dia pesado. Acolha o que você sente. Amanhã é um novo dia.' : 'Obrigada por se olhar hoje.'}
        </p>
      </div>
    </section>
  )
}

function CheckinDeHoje() {
  const p = usePaciente()
  const navegar = useNavigate()
  const [pratica, setPratica] = useState<boolean | null>(null)
  const [desconforto, setDesconforto] = useState<boolean | null>(null)
  const [energia, setEnergia] = useState<number | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const completo = pratica !== null && desconforto !== null && energia !== null
  const perguntaPratica = `Fiz a prática de ${p.minutosPratica} minutos?`
  const perguntaDesconforto = 'Hoje teve uma situação de desconforto?'

  async function salvar() {
    if (!completo) return
    setSalvando(true)
    setErro('')
    try {
      await p.salvar(async () => {
        const { error } = await supabase.from('checkins').upsert(
          { patient_id: p.paciente!.id, date: p.hoje, practice_done: pratica, had_fight: desconforto, energy: energia },
          { onConflict: 'patient_id,date' },
        )
        if (error) throw error
      })
      if (desconforto) navegar('/app/registro')
    } catch {
      setErro('Não conseguimos salvar agora. Confira a internet e tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  const simNao = [
    { valor: true, rotulo: 'Sim' },
    { valor: false, rotulo: 'Não' },
  ]

  return (
    <section className="cartao border-ambar/50 surgir">
      <h2 className="text-xl font-semibold">Check-in de hoje</h2>
      <p className="text-sm text-suave">Três toques e pronto. +{XP.checkin} pontos de luz.</p>
      <div className="mt-4 space-y-5">
        <div>
          <p className="rotulo">{perguntaPratica}</p>
          <Escolha rotulo={perguntaPratica} opcoes={simNao} valor={pratica} aoMudar={setPratica} colunas={2} />
        </div>
        <div>
          <p className="rotulo">{perguntaDesconforto}</p>
          <Escolha rotulo={perguntaDesconforto} opcoes={simNao} valor={desconforto} aoMudar={setDesconforto} colunas={2} />
        </div>
        <div>
          <p className="rotulo">Minha energia hoje</p>
          <Escolha rotulo="Minha energia hoje" colunas={5} valor={energia} aoMudar={setEnergia}
            opcoes={[1, 2, 3, 4, 5].map((n) => ({ valor: n, rotulo: String(n) }))} />
          <div className="mt-1 flex justify-between text-xs text-suave"><span>Bem baixa</span><span>Bem alta</span></div>
        </div>
        {erro && <Aviso>{erro}</Aviso>}
        <button className="btn-principal w-full" disabled={!completo || salvando} onClick={salvar}>
          {salvando ? 'Salvando…' : desconforto ? 'Salvar e registrar o desconforto' : 'Salvar check-in'}
        </button>
      </div>
    </section>
  )
}
