import { usePaciente } from './dados'
import { SELOS } from '../../lib/progresso'
import { Chama, Modal } from '../../components/ui'

export default function Comemoracao() {
  const { comemoracao, fecharComemoracao } = usePaciente()
  if (!comemoracao) return null
  const selos = comemoracao.selos.map((c) => SELOS.find((s) => s.code === c)).filter(Boolean)
  return (
    <Modal aberto aoFechar={fecharComemoracao} titulo="Comemoração">
      <div className="text-center">
        {comemoracao.nivel ? (
          <>
            <Chama className="mx-auto h-20 w-20 brilho" />
            <p className="mt-3 text-sm uppercase tracking-wider text-suave">Novo nível</p>
            <h2 className="text-3xl font-semibold text-ambar-forte">{comemoracao.nivel}</h2>
            <p className="mt-2 text-suave">Sua luz está crescendo. Cada pequeno passo conta.</p>
          </>
        ) : (
          <h2 className="text-2xl font-semibold">Um novo selo para você</h2>
        )}
        {selos.length > 0 && (
          <ul className="mt-5 space-y-2">
            {selos.map((s) => (
              <li key={s!.code} className="surgir flex items-center gap-3 rounded-2xl bg-ambar-claro p-3 text-left">
                <span className="brilho text-3xl" aria-hidden="true">{s!.icone}</span>
                <span>
                  <span className="block font-semibold">{s!.nome}</span>
                  <span className="text-sm text-suave">{s!.descricao}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <button className="btn-principal mt-6 w-full" onClick={fecharComemoracao}>Que bom!</button>
      </div>
    </Modal>
  )
}
