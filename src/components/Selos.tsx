import { SELOS } from '../lib/progresso'

export default function Selos({ ganhos }: { ganhos: string[] }) {
  const conjunto = new Set(ganhos)
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {SELOS.map((s) => {
        const tem = conjunto.has(s.code)
        return (
          <li key={s.code} className={`rounded-2xl border p-3 text-center ${tem ? 'border-ambar/50 bg-ambar-claro' : 'border-dashed border-linha opacity-60'}`}>
            <div className={`text-3xl ${tem ? '' : 'grayscale'}`} aria-hidden="true">{s.icone}</div>
            <p className="mt-1 text-sm font-medium leading-tight">{s.nome}</p>
            <p className="mt-0.5 text-xs text-suave">{tem ? s.descricao : 'Ainda por vir'}</p>
          </li>
        )
      })}
    </ul>
  )
}
