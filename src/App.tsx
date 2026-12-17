import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { configurado } from './lib/supabase'
import { Carregando } from './components/ui'
import Entrar from './pages/Entrar'

const AreaPaciente = lazy(() => import('./pages/app/AreaPaciente'))
const AreaPainel = lazy(() => import('./pages/painel/AreaPainel'))

function Protegida({ papel, children }: { papel: 'terapeuta' | 'paciente'; children: ReactNode }) {
  const auth = useAuth()
  if (auth.carregando) return <Carregando />
  if (!auth.sessao) return <Navigate to="/entrar" replace />
  if (auth.papel !== papel) return <Navigate to={auth.papel === 'terapeuta' ? '/painel' : '/app'} replace />
  return <>{children}</>
}

function Inicial() {
  const auth = useAuth()
  if (auth.carregando) return <Carregando />
  if (!auth.sessao) return <Navigate to="/entrar" replace />
  return <Navigate to={auth.papel === 'terapeuta' ? '/painel' : '/app'} replace />
}

function FaltaConfigurar() {
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-semibold">Quase lá</h1>
      <p className="mt-3 text-suave">
        O app ainda não está ligado ao banco de dados. Siga o passo a passo do arquivo README para preencher as chaves.
      </p>
    </main>
  )
}

export default function App() {
  if (!configurado) return <FaltaConfigurar />
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/" element={<Inicial />} />
            <Route path="/entrar" element={<Entrar />} />
            <Route path="/app/*" element={<Protegida papel="paciente"><AreaPaciente /></Protegida>} />
            <Route path="/painel/*" element={<Protegida papel="terapeuta"><AreaPainel /></Protegida>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
