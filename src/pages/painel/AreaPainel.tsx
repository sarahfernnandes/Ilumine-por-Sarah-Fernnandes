import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { textoDoAlerta } from '../../lib/alertas'
import { formatarDataHora } from '../../lib/datas'
import type { Alerta, Paciente } from '../../lib/tipos'
import Lista from './Lista'
import Ficha from './Ficha'
import Cadastrar from './Cadastrar'
import Configuracoes from './Configuracoes'

interface CtxPainel {
  pacientes: Paciente[]
  alertas: Alerta[] // não lidos
  recarregar: () => Promise<void>
  marcarLido: (ids: string[]) => Promise<void>
  carregando: boolean
}

const Ctx = createContext<CtxPainel | null>(null)
export function usePainel() {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePainel fora do provider')
  return v
}

export default function AreaPainel() {
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [carregando, setCarregando] = useState(true)

  const recarregar = useCallback(async () => {
    const [p, a] = await Promise.all([
      supabase.from('patients').select('*').order('name'),
      supabase.from('alerts').select('*').is('read_at', null).order('created_at', { ascending: false }).limit(100),
    ])
    if (p.data) setPacientes(p.data as Paciente[])
    if (a.data) setAlertas(a.data as Alerta[])
    setCarregando(false)
  }, [])

  const marcarLido = useCallback(async (ids: string[]) => {
    if (!ids.length) return
    setAlertas((atual) => atual.filter((a) => !ids.includes(a.id)))
    await supabase.from('alerts').update({ read_at: new Date().toISOString() }).in('id', ids)
  }, [])

  useEffect(() => {
    recarregar()
    const intervalo = setInterval(recarregar, 60_000)
    const aoVoltar = () => document.visibilityState === 'visible' && recarregar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [recarregar])

  return (
    <Ctx.Provider value={{ pacientes, alertas, recarregar, marcarLido, carregando }}>
      <div className="mx-auto min-h-screen max-w-5xl pb-16">
        <Topo />
        <main className="px-4 pt-4 sm:px-6">
          <Routes>
            <Route index element={<Lista />} />
            <Route path="cliente/:id" element={<Ficha />} />
            <Route path="paciente/:id" element={<RedirecionarFicha />} />
            <Route path="cadastrar" element={<Cadastrar />} />
            <Route path="configuracoes" element={<Configuracoes />} />
          </Routes>
        </main>
      </div>
    </Ctx.Provider>
  )
}

function Topo() {
  const { sair } = useAuth()
  const link = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-ambar-claro text-ambar-forte' : 'text-suave hover:text-texto'}`
  return (
    <header className="sticky top-0 z-30 border-b border-linha bg-fundo/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link to="/painel" className="font-titulo text-xl font-semibold text-ambar-forte">
          Ilumine <span className="text-base font-normal text-suave">· Painel</span>
        </Link>
        <div className="flex items-center gap-1">
          <Sininho />
          <button className="btn-texto text-sm text-suave" onClick={sair}>Sair</button>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2 sm:px-5">
        <NavLink to="/painel" end className={link}>Clientes</NavLink>
        <NavLink to="/painel/cadastrar" className={link}>Cadastrar cliente</NavLink>
        <NavLink to="/painel/configuracoes" className={link}>Configurações</NavLink>
      </nav>
    </header>
  )
}

function Sininho() {
  const { alertas, pacientes, marcarLido } = usePainel()
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const navegar = useNavigate()

  useEffect(() => {
    if (!aberto) return
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false) }
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [aberto])

  const nome = (id: string | null) => pacientes.find((p) => p.id === id)?.name.split(' ')[0] ?? 'Cliente'

  return (
    <div className="relative" ref={caixa}>
      <button className="relative rounded-full p-2.5 text-xl hover:bg-ambar-claro" aria-label={`Alertas: ${alertas.length} não lidos`} onClick={() => setAberto(!aberto)}>
        <span aria-hidden="true">🔔</span>
        {alertas.length > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-vermelho px-1 text-xs font-semibold text-white">
            {alertas.length > 99 ? '99+' : alertas.length}
          </span>
        )}
      </button>
      {aberto && (
        <div className="cartao surgir absolute right-0 top-12 z-40 w-[min(92vw,380px)] p-0">
          <div className="flex items-center justify-between border-b border-linha px-4 py-3">
            <p className="font-semibold">Alertas</p>
            {alertas.length > 0 && (
              <button className="text-sm text-ambar-forte" onClick={() => marcarLido(alertas.map((a) => a.id))}>Marcar todos como lidos</button>
            )}
          </div>
          {alertas.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-suave">Nenhum alerta novo.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-linha overflow-y-auto">
              {alertas.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-4 py-3">
                  <button className="flex-1 text-left" onClick={() => { setAberto(false); navegar(a.patient_id ? `/painel/cliente/${a.patient_id}` : '/painel') }}>
                    <p className={`text-sm font-medium ${a.type === 'ajuda' || a.type === 'reacao5' ? 'text-vermelho' : ''}`}>
                      {textoDoAlerta(a.type, nome(a.patient_id))}
                    </p>
                    {a.type === 'resumo' && a.detail && <p className="mt-1 whitespace-pre-line text-xs text-suave">{a.detail}</p>}
                    <p className="text-xs text-suave">{formatarDataHora(a.created_at)}</p>
                  </button>
                  <button className="shrink-0 rounded-full border border-linha px-2.5 py-1 text-xs text-suave hover:border-ambar" onClick={() => marcarLido([a.id])}>
                    Lido
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** Endereço antigo da ficha (de avisos já enviados) leva para o novo. */
function RedirecionarFicha() {
  const { id } = useParams()
  return <Navigate to={`/painel/cliente/${id}`} replace />
}
