import { NavLink, Navigate, Route, Routes, Link } from 'react-router-dom'
import { DadosPacienteProvider, usePaciente } from './dados'
import { useAuth } from '../../lib/auth'
import { Aviso, Carregando } from '../../components/ui'
import Consentimento from './Consentimento'
import Inicio from './Inicio'
import RegistroDesconforto from './RegistroDesconforto'
import Jornada from './Jornada'
import Evolucao from './Evolucao'
import Ajuda from './Ajuda'
import Comemoracao from './Comemoracao'

export default function AreaPaciente() {
  return (
    <DadosPacienteProvider>
      <Conteudo />
    </DadosPacienteProvider>
  )
}

function Conteudo() {
  const { carregando, erro, paciente, recarregar } = usePaciente()
  const { sair } = useAuth()

  if (carregando) return <Carregando />
  if (erro)
    return (
      <main className="mx-auto max-w-md space-y-4 px-5 py-10">
        <Aviso>{erro}</Aviso>
        <button className="btn-principal w-full" onClick={() => recarregar()}>Tentar de novo</button>
      </main>
    )
  if (!paciente || paciente.archived)
    return (
      <main className="mx-auto max-w-md space-y-4 px-5 py-16 text-center">
        <h1 className="text-2xl font-semibold">Seu acesso não está ativo</h1>
        <p className="text-suave">Fale com a Sarah para liberar o seu acesso.</p>
        <button className="btn-secundario" onClick={sair}>Sair</button>
      </main>
    )
  if (!paciente.consent_at) return <Consentimento />

  return (
    <div className="mx-auto min-h-screen max-w-md pb-28">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-fundo/90 px-5 pb-2 pt-[max(env(safe-area-inset-top),12px)] backdrop-blur">
        <Link to="/app" className="font-titulo text-xl font-semibold text-ambar-forte">Ilumine</Link>
        <Link to="/app/ajuda" className="rounded-full border border-linha px-3 py-1.5 text-sm text-suave hover:border-vermelho/60 hover:text-vermelho">
          Preciso de ajuda
        </Link>
      </header>
      <main className="px-5 pt-2">
        <Routes>
          <Route index element={<Inicio />} />
          <Route path="registro" element={<RegistroDesconforto />} />
          <Route path="briga" element={<Navigate to="/app/registro" replace />} />
          <Route path="jornada" element={<Jornada />} />
          <Route path="evolucao" element={<Evolucao />} />
          <Route path="ajuda" element={<Ajuda />} />
        </Routes>
      </main>
      <Navegacao />
      <Comemoracao />
    </div>
  )
}

function Navegacao() {
  const itens = [
    { para: '/app', rotulo: 'Início', icone: '☀️', fim: true },
    { para: '/app/jornada', rotulo: 'Jornada', icone: '🧭', fim: false },
    { para: '/app/evolucao', rotulo: 'Evolução', icone: '📈', fim: false },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-cartao/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-md">
        {itens.map((i) => (
          <li key={i.para} className="flex-1">
            <NavLink to={i.para} end={i.fim}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${isActive ? 'text-ambar-forte' : 'text-suave'}`}>
              <span className="text-xl" aria-hidden="true">{i.icone}</span>
              {i.rotulo}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
