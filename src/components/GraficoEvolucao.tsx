import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Semanal } from '../lib/progresso'

interface Props {
  porSemana: Semanal
  pontoDePartida: number | null
  semanaAtual: number
  /** No painel, o texto fala da paciente em vez de falar com ela. */
  daTerapeuta?: boolean
}

interface Linha { semana: number; rotulo: string; automaticas: number; evidencias: number }

function Dica({ active, payload }: { active?: boolean; payload?: { payload: Linha }[] }) {
  if (!active || !payload?.length) return null
  const { semana, automaticas, evidencias } = payload[0].payload
  return (
    <div className="rounded-xl border border-linha bg-cartao px-3 py-2 text-sm shadow">
      <p className="font-medium">Semana {semana}</p>
      <p className="flex items-center gap-2"><Ponto cor="--grafico" />{evidencias} {evidencias === 1 ? 'resposta diferente' : 'respostas diferentes'}</p>
      <p className="flex items-center gap-2"><Ponto cor="--grafico-2" />{automaticas} no automático</p>
    </div>
  )
}

function Ponto({ cor }: { cor: string }) {
  return <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: `rgb(var(${cor}))` }} aria-hidden="true" />
}

export default function GraficoEvolucao({ porSemana, pontoDePartida, semanaAtual, daTerapeuta }: Props) {
  const dados: Linha[] = porSemana.automaticas.slice(0, semanaAtual).map((automaticas, i) => ({
    semana: i + 1, rotulo: `S${i + 1}`, automaticas, evidencias: porSemana.evidencias[i],
  }))
  const maiorValor = Math.max(3, pontoDePartida ?? 0, ...porSemana.automaticas, ...porSemana.evidencias)
  const passo = maiorValor > 8 ? 2 : 1
  const maximo = Math.ceil((maiorValor + 1) / passo) * passo
  const marcas = Array.from({ length: maximo / passo + 1 }, (_, i) => i * passo)

  return (
    <figure>
      <figcaption className="mb-3">
        <p className="font-medium">Registro de Evidências</p>
        <p className="text-sm text-suave">
          {daTerapeuta
            ? 'Por semana: as vezes em que ela experimentou uma resposta diferente e as vezes em que reagiu no automático.'
            : 'Por semana: as vezes em que você experimentou uma resposta diferente e as vezes em que reagiu no automático.'}
          {pontoDePartida !== null && ` A linha tracejada é ${daTerapeuta ? 'o ponto' : 'o seu ponto'} de partida: ${pontoDePartida} no automático por semana.`}
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <li className="flex items-center gap-2"><Ponto cor="--grafico" />Respostas diferentes</li>
          <li className="flex items-center gap-2"><Ponto cor="--grafico-2" />No automático</li>
        </ul>
      </figcaption>
      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dados} margin={{ top: 16, right: 8, left: -24, bottom: 0 }} barCategoryGap="24%" barGap={2}>
            <CartesianGrid vertical={false} stroke="rgb(var(--linha))" />
            <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--suave))', fontSize: 12 }} />
            <YAxis allowDecimals={false} domain={[0, maximo]} ticks={marcas} interval={0} tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--suave))', fontSize: 12 }} />
            <Tooltip content={<Dica />} cursor={{ fill: 'rgb(var(--ambar-claro))', opacity: 0.5 }} />
            <Bar dataKey="evidencias" fill="rgb(var(--grafico))" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            <Bar dataKey="automaticas" fill="rgb(var(--grafico-2))" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            {pontoDePartida !== null && (
              <ReferenceLine y={pontoDePartida} stroke="rgb(var(--texto))" strokeDasharray="5 4" strokeWidth={1.5}
                label={{ value: 'Ponto de partida', position: 'insideTopRight', fill: 'rgb(var(--suave))', fontSize: 11 }} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Respostas diferentes e respostas no automático por semana</caption>
        <thead><tr><th>Semana</th><th>Respostas diferentes</th><th>No automático</th></tr></thead>
        <tbody>{dados.map((d) => <tr key={d.semana}><td>{d.semana}</td><td>{d.evidencias}</td><td>{d.automaticas}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
