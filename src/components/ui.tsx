import type { ReactNode } from 'react'

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-suave">
      <Chama className="h-10 w-10 brilho" />
      <p>{texto}</p>
    </div>
  )
}

export function Chama({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="chama-g" cx="50%" cy="42%" r="60%">
          <stop offset="0" stopColor="#FFE7A8" />
          <stop offset="0.55" stopColor="#F2B233" />
          <stop offset="1" stopColor="#D98E04" />
        </radialGradient>
      </defs>
      <path d="M256 104c34 58 92 98 92 170a92 92 0 0 1-184 0c0-72 58-112 92-170z" fill="url(#chama-g)" />
      <path d="M256 214c16 26 40 44 40 76a40 40 0 0 1-80 0c0-32 24-50 40-76z" fill="#FFF6DD" />
    </svg>
  )
}

export function Aviso({ tipo = 'erro', children }: { tipo?: 'erro' | 'ok' | 'info'; children: ReactNode }) {
  const cores = {
    erro: 'border-vermelho/40 bg-vermelho/10 text-vermelho',
    ok: 'border-verde/40 bg-verde/10 text-verde',
    info: 'border-ambar/40 bg-ambar-claro text-texto',
  }
  return <div role={tipo === 'erro' ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm ${cores[tipo]}`}>{children}</div>
}

interface Opcao<T> { valor: T; rotulo: ReactNode; descricao?: string }

/** Botões grandes de escolha única (chips / sim e não / escala). */
export function Escolha<T extends string | number | boolean>({
  opcoes, valor, aoMudar, colunas, rotulo,
}: {
  opcoes: Opcao<T>[]
  valor: T | null
  aoMudar: (v: T) => void
  colunas?: number
  rotulo: string
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={colunas ? 'grid gap-2' : 'flex flex-wrap gap-2'}
      style={colunas ? { gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` } : undefined}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor
        return (
          <button key={String(o.valor)} type="button" role="radio" aria-checked={ativo} onClick={() => aoMudar(o.valor)}
            className={`min-h-[52px] rounded-2xl border px-4 py-2.5 text-base font-medium transition active:scale-[.97] ${
              ativo ? 'border-ambar bg-ambar text-white dark:text-fundo shadow-sm' : 'border-linha bg-cartao text-texto hover:border-ambar/60'
            }`}>
            {o.rotulo}
            {o.descricao && <span className={`block text-xs font-normal ${ativo ? 'opacity-90' : 'text-suave'}`}>{o.descricao}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function BarraProgresso({ valor, rotulo }: { valor: number; rotulo: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, valor)) * 100)
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-ambar-claro" role="progressbar" aria-label={rotulo} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-ambar transition-all duration-700" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Modal({ aberto, aoFechar, children, titulo }: { aberto: boolean; aoFechar: () => void; children: ReactNode; titulo: string }) {
  if (!aberto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={aoFechar}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className="cartao surgir w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

/** Botões de escolha múltipla (marcar e desmarcar). */
export function EscolhaMultipla({ opcoes, valores, aoMudar, rotulo }: {
  opcoes: string[]
  valores: string[]
  aoMudar: (v: string[]) => void
  rotulo: string
}) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap gap-2">
      {opcoes.map((o) => {
        const ativo = valores.includes(o)
        return (
          <button key={o} type="button" aria-pressed={ativo}
            onClick={() => aoMudar(ativo ? valores.filter((v) => v !== o) : [...valores, o])}
            className={`min-h-[44px] rounded-2xl border px-3.5 py-2 text-[15px] font-medium transition active:scale-[.97] ${
              ativo ? 'border-ambar bg-ambar-claro text-texto' : 'border-linha bg-cartao text-texto hover:border-ambar/60'
            }`}>
            {ativo && <span aria-hidden="true">✓ </span>}{o}
          </button>
        )
      })}
    </div>
  )
}
