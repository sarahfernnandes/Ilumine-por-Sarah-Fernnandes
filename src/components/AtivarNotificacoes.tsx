import { useEffect, useState } from 'react'
import { abertoPeloIcone, ativarNotificacoes, eIphone, inscricaoAtual, suportaPush } from '../lib/push'
import { Aviso } from './ui'

export default function AtivarNotificacoes({ compacto = false }: { compacto?: boolean }) {
  const [ativo, setAtivo] = useState<boolean | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    inscricaoAtual().then((s) => setAtivo(Boolean(s) && Notification.permission === 'granted')).catch(() => setAtivo(false))
  }, [])

  async function ativar() {
    setEnviando(true)
    setErro('')
    try {
      await ativarNotificacoes()
      setAtivo(true)
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  if (ativo === null) return null
  if (ativo && compacto) return null

  const iphoneForaDoIcone = eIphone() && !abertoPeloIcone()

  return (
    <section className="cartao">
      <h2 className="text-lg font-semibold">Avisos no celular</h2>
      {ativo ? (
        <p className="mt-1 text-sm text-verde">✓ Notificações ativas neste aparelho.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-suave">Receba um aviso quando uma paciente pedir ajuda ou precisar de atenção.</p>
          <p className={`mt-2 text-sm ${iphoneForaDoIcone ? 'font-medium text-ambar-forte' : 'text-suave'}`}>
            No iPhone: primeiro adicione o Ilumine à tela de início (botão Compartilhar, depois “Adicionar à Tela de Início”) e abra o painel por esse ícone. Só então ative.
          </p>
          {!suportaPush() && !iphoneForaDoIcone && <div className="mt-3"><Aviso>Este navegador não aceita notificações.</Aviso></div>}
          {erro && <div className="mt-3"><Aviso>{erro}</Aviso></div>}
          <button className="btn-principal mt-3 w-full sm:w-auto" onClick={ativar} disabled={enviando}>
            {enviando ? 'Ativando…' : 'Ativar notificações neste aparelho'}
          </button>
        </>
      )}
      {ativo && (
        <button className="btn-texto mt-1 px-0 text-sm" onClick={ativar} disabled={enviando}>Ativar de novo</button>
      )}
    </section>
  )
}
