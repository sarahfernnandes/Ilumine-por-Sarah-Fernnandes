import { usePaciente } from './dados'
import { PILARES, TOTAL_SEMANAS } from '../../lib/progresso'

export default function Jornada() {
  const { semanas, semana: semanaDoMetodo, continuidade, diasDeSuporte } = usePaciente()
  // Na Continuidade, as 8 semanas aparecem todas como concluídas
  const atual = continuidade ? TOTAL_SEMANAS + 1 : semanaDoMetodo

  return (
    <div className="space-y-6 pb-4">
      <header>
        <h1 className="text-3xl font-semibold">Sua jornada</h1>
        <p className="mt-1 text-suave">
          {continuidade ? 'As 8 semanas foram concluídas. A autonomia é o que permanece.' : `Semana ${atual} de ${TOTAL_SEMANAS}. Um passo de cada vez.`}
        </p>
      </header>

      {PILARES.map((etapa, i) => (
        <section key={etapa.nome}>
          <p className="text-xs font-semibold uppercase tracking-wider text-ambar-forte">Pilar {i + 1}</p>
          <h2 className="text-xl font-semibold">{etapa.nome}</h2>
          <p className="text-sm text-suave">{etapa.resumo}</p>
          <p className="mb-3 text-sm italic text-suave">{etapa.frase}</p>
          <ol className="relative space-y-3 border-l-2 border-linha pl-5">
            {etapa.semanas.map((n) => {
              const s = semanas.find((x) => x.number === n)
              const passada = n < atual
              const eAtual = n === atual
              return (
                <li key={n} className="relative">
                  <span aria-hidden="true"
                    className={`absolute -left-[33px] top-3 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs ${
                      passada ? 'border-verde bg-verde text-white dark:text-fundo' : eAtual ? 'border-ambar bg-ambar text-white dark:text-fundo brilho' : 'border-linha bg-cartao text-suave'
                    }`}>
                    {passada ? '✓' : eAtual ? '●' : '🔒'}
                  </span>
                  <div className={`rounded-2xl border p-4 ${eAtual ? 'border-ambar bg-ambar-claro shadow-sm' : passada ? 'border-linha bg-cartao' : 'border-dashed border-linha opacity-70'}`}>
                    <p className="text-sm text-suave">
                      Semana {n}
                      {passada && ' · concluída'}
                      {eAtual && ' · você está aqui'}
                    </p>
                    <p className="font-semibold">{s?.title}</p>
                    {(eAtual || passada) && s && <p className="mt-1 text-sm">{s.task}</p>}
                    {!eAtual && !passada && <p className="mt-1 text-sm text-suave">Abre na semana {n}.</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}

      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-ambar-forte">Depois das 8 semanas</p>
        <h2 className="text-xl font-semibold">Continuidade</h2>
        <div className={`mt-3 rounded-2xl border p-4 ${continuidade ? 'border-ambar bg-ambar-claro shadow-sm' : 'border-dashed border-linha opacity-70'}`}>
          <p className="text-sm text-suave">
            30 dias de suporte{continuidade && (diasDeSuporte > 0 ? ` · faltam ${diasDeSuporte} ${diasDeSuporte === 1 ? 'dia' : 'dias'}` : ' · concluídos')}
          </p>
          <p className="font-semibold">Seu Plano de Continuidade</p>
          <p className="mt-1 text-sm">As práticas que permanecem, os recursos que você leva para outros contextos e o caminho de volta quando um padrão antigo aparecer.</p>
        </div>
      </section>
    </div>
  )
}
