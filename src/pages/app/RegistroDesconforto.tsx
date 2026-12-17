import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { chamarFuncao } from '../../lib/api'
import { usePaciente } from './dados'
import { CORPO, EMOCOES, ONDE, RESPOSTAS } from '../../lib/registro'
import { Aviso, Escolha, EscolhaMultipla } from '../../components/ui'
import type { Onde, RespostaAutomatica } from '../../lib/tipos'

export default function RegistroDesconforto() {
  const p = usePaciente()
  const navegar = useNavigate()
  const [onde, setOnde] = useState<Onde | null>(null)
  const [oQue, setOQue] = useState('')
  const [emocoes, setEmocoes] = useState<string[]>([])
  const [corpo, setCorpo] = useState<string[]>([])
  const [intensidade, setIntensidade] = useState<number | null>(null)
  const [pensamento, setPensamento] = useState('')
  const [automatica, setAutomatica] = useState<RespostaAutomatica | null>(null)
  const [diferente, setDiferente] = useState<boolean | null>(null)
  const [acao, setAcao] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [feito, setFeito] = useState<null | { intensidade: number; diferente: boolean }>(null)

  const completo = onde !== null && intensidade !== null && diferente !== null

  function limpar() {
    setOnde(null); setOQue(''); setEmocoes([]); setCorpo([]); setIntensidade(null)
    setPensamento(''); setAutomatica(null); setDiferente(null); setAcao(''); setFeito(null)
  }

  async function salvar() {
    if (!completo) return setErro('Faltam algumas respostas.')
    setSalvando(true)
    setErro('')
    const salvo = { id: null as string | null }
    try {
      await p.salvar(async () => {
        const { data, error } = await supabase.from('fights').insert({
          patient_id: p.paciente!.id,
          with_whom: onde,
          what_happened: oQue.trim(),
          emotion: emocoes.join(', '),
          body_signal: corpo.join(', '),
          reaction_size: intensidade,
          first_thought: pensamento.trim(),
          automatic_response: automatica,
          used_script: diferente,
          new_action: acao.trim(),
        }).select('id').single()
        if (error) throw error
        salvo.id = data.id
      })
      if (intensidade === 5 && salvo.id) {
        chamarFuncao('alerta', { tipo: 'reacao5', briga_id: salvo.id }).catch(() => {})
      }
      setFeito({ intensidade: intensidade!, diferente: diferente! })
      window.scrollTo({ top: 0 })
    } catch {
      setErro('Não conseguimos salvar agora. Confira a internet e tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  if (feito) return <Depois {...feito} aoVoltar={() => navegar('/app')} aoNovo={limpar} />

  return (
    <div className="space-y-5 pb-4">
      <div className="rounded-3xl bg-ambar-claro px-5 py-6 text-center">
        <p className="text-sm text-suave">Diante do desconforto, a pergunta:</p>
        <h1 className="mt-1 text-2xl font-semibold leading-snug">Qual ação me aproxima do que desejo viver?</h1>
      </div>

      <div>
        <p className="rotulo">Onde aconteceu?</p>
        <Escolha rotulo="Onde aconteceu?" opcoes={ONDE} valor={onde} aoMudar={setOnde} />
      </div>

      <div>
        <label htmlFor="oque" className="rotulo">O que aconteceu? (uma linha, só o fato)</label>
        <input id="oque" className="campo" maxLength={160} placeholder="Ex.: ele chegou tarde sem avisar"
          value={oQue} onChange={(e) => setOQue(e.target.value)} />
      </div>

      <div>
        <p className="rotulo">O que senti?</p>
        <EscolhaMultipla rotulo="O que senti?" opcoes={EMOCOES} valores={emocoes} aoMudar={setEmocoes} />
      </div>

      <div>
        <p className="rotulo">Onde senti no corpo?</p>
        <EscolhaMultipla rotulo="Onde senti no corpo?" opcoes={CORPO} valores={corpo} aoMudar={setCorpo} />
      </div>

      <div>
        <p className="rotulo">Intensidade do desconforto</p>
        <Escolha rotulo="Intensidade do desconforto" colunas={5} valor={intensidade} aoMudar={setIntensidade}
          opcoes={[1, 2, 3, 4, 5].map((n) => ({ valor: n, rotulo: String(n) }))} />
        <div className="mt-1 flex justify-between text-xs text-suave"><span>1 = leve</span><span>5 = muito intenso</span></div>
      </div>

      <div>
        <label htmlFor="pensamento" className="rotulo">Que pensamento veio?</label>
        <input id="pensamento" className="campo" maxLength={200} placeholder="Ex.: eu nunca sou prioridade"
          value={pensamento} onChange={(e) => setPensamento(e.target.value)} />
        <p className="mt-1 text-xs text-suave">Um pensamento é uma interpretação, não necessariamente uma verdade.</p>
      </div>

      <div>
        <p className="rotulo">Qual seria a minha resposta automática?</p>
        <Escolha rotulo="Qual seria a minha resposta automática?" opcoes={RESPOSTAS} valor={automatica} aoMudar={setAutomatica} />
      </div>

      <div>
        <p className="rotulo">Experimentei uma resposta diferente?</p>
        <Escolha rotulo="Experimentei uma resposta diferente?" colunas={2} valor={diferente} aoMudar={setDiferente}
          opcoes={[{ valor: true, rotulo: 'Sim' }, { valor: false, rotulo: 'Ainda não' }]} />
      </div>

      {diferente !== null && (
        <div className="surgir">
          <label htmlFor="acao" className="rotulo">
            {diferente ? 'O que eu fiz de diferente?' : 'Qual ação me aproximaria do que desejo viver?'}
          </label>
          <input id="acao" className="campo" maxLength={200}
            placeholder={diferente ? 'Ex.: respirei e falei com calma o que eu precisava' : 'Ex.: na próxima vez, pedir um tempo antes de responder'}
            value={acao} onChange={(e) => setAcao(e.target.value)} />
        </div>
      )}

      {erro && <Aviso>{erro}</Aviso>}
      <button className="btn-principal w-full" disabled={!completo || salvando} onClick={salvar}>
        {salvando ? 'Salvando…' : 'Salvar registro'}
      </button>
      <Link to="/app" className="btn-texto w-full">Voltar</Link>
    </div>
  )
}

function Depois({ intensidade, diferente, aoVoltar, aoNovo }: { intensidade: number; diferente: boolean; aoVoltar: () => void; aoNovo: () => void }) {
  let icone = '🕯️'
  let titulo = 'Registro salvo'
  let texto = 'O desconforto também pode revelar o que você está desenvolvendo.'
  if (diferente) {
    icone = '✨'
    titulo = 'Mais uma evidência'
    texto = 'Você experimentou uma resposta diferente. É assim que o novo começa a ser vivido.'
  } else if (intensidade >= 4) {
    titulo = 'Obrigada por registrar'
    texto = 'Foi um momento difícil, e você teve coragem de olhar para ele. Respire. Reconhecer o automático já é parte do caminho.'
  }
  return (
    <div className="surgir space-y-4 py-6 text-center">
      <div className="text-5xl" aria-hidden="true">{icone}</div>
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <p className="text-suave">{texto}</p>
      <button className="btn-principal w-full" onClick={aoVoltar}>Voltar ao início</button>
      <button className="btn-texto w-full" onClick={aoNovo}>Registrar outro desconforto</button>
    </div>
  )
}
