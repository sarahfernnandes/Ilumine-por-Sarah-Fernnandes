import { usePaciente } from './dados'
import GraficoEvolucao from '../../components/GraficoEvolucao'
import Selos from '../../components/Selos'
import { formatarDataHora } from '../../lib/datas'

export default function Evolucao() {
  const p = usePaciente()
  const evidencias = p.registros.filter((r) => r.used_script)

  return (
    <div className="space-y-5 pb-4">
      <h1 className="text-3xl font-semibold">Minha evolução</h1>

      <section className="cartao">
        <GraficoEvolucao porSemana={p.porSemana} pontoDePartida={p.paciente!.baseline_small_fights} semanaAtual={p.semana} />
      </section>

      <section className="grid grid-cols-3 gap-3 text-center">
        <Numero valor={p.checkins.length} rotulo="check-ins" />
        <Numero valor={p.registros.length} rotulo="desconfortos registrados" />
        <Numero valor={evidencias.length} rotulo="evidências de mudança" />
      </section>

      {evidencias.length > 0 && (
        <section className="cartao">
          <h2 className="text-xl font-semibold">Minhas evidências</h2>
          <p className="mb-3 text-sm text-suave">Situações que você viveu de um jeito diferente.</p>
          <ul className="space-y-3">
            {evidencias.slice(0, 10).map((r) => (
              <li key={r.id} className="border-l-2 border-ambar pl-3 text-[15px]">
                {r.new_action || r.what_happened || 'Experimentei uma resposta diferente.'}
                <span className="block text-xs text-suave">{formatarDataHora(r.created_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-xl font-semibold">Selos</h2>
        <Selos ganhos={p.selos.map((s) => s.code)} />
      </section>
    </div>
  )
}

function Numero({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div className="cartao px-2 py-4">
      <p className="font-titulo text-3xl font-semibold text-ambar-forte">{valor}</p>
      <p className="text-xs text-suave">{rotulo}</p>
    </div>
  )
}
