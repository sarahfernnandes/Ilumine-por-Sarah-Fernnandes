import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Aviso, Chama } from '../components/ui'

export default function Entrar() {
  const { sessao, carregando } = useAuth()
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email')
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [info, setInfo] = useState('')

  if (!carregando && sessao) return <Navigate to="/" replace />

  async function pedirCodigo(e?: FormEvent) {
    e?.preventDefault()
    setErro(''); setInfo('')
    const limpo = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(limpo)) return setErro('Confira o e-mail digitado.')
    setEnviando(true)
    const { error } = await supabase.auth.signInWithOtp({ email: limpo, options: { shouldCreateUser: false } })
    setEnviando(false)
    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('signup') || msg.includes('not found') || error.status === 422 || error.status === 400) {
        return setErro('Esse e-mail ainda não tem acesso. Fale com a Sarah para liberar.')
      }
      if (error.status === 429 || msg.includes('rate')) {
        return setErro('Muitos pedidos seguidos. Espere um minuto e tente de novo.')
      }
      return setErro('Não conseguimos enviar o código agora. Tente de novo em instantes.')
    }
    setEmail(limpo)
    setEtapa('codigo')
    setInfo(`Enviamos um código para ${limpo}.`)
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const token = codigo.replace(/\D/g, '')
    if (token.length < 6) return setErro('O código tem 6 números.')
    setEnviando(true)
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    setEnviando(false)
    if (error) return setErro('Código incorreto ou vencido. Confira ou peça um novo.')
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-10 text-center">
        <Chama className="mx-auto h-16 w-16 brilho" />
        <h1 className="mt-4 text-4xl font-semibold">Ilumine</h1>
        <p className="mt-2 text-suave">O obstáculo é o caminho.</p>
      </div>

      {etapa === 'email' ? (
        <form onSubmit={pedirCodigo} className="space-y-4">
          <div>
            <label htmlFor="email" className="rotulo">Seu e-mail</label>
            <input id="email" type="email" inputMode="email" autoComplete="email" className="campo"
              placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </div>
          {erro && <Aviso>{erro}</Aviso>}
          <button className="btn-principal w-full" disabled={enviando}>{enviando ? 'Enviando…' : 'Receber código'}</button>
          <p className="text-center text-sm text-suave">Você vai receber um código no seu e-mail. Não precisa de senha.</p>
        </form>
      ) : (
        <form onSubmit={confirmar} className="space-y-4">
          {info && <Aviso tipo="info">{info} Olhe também a caixa de spam.</Aviso>}
          <div>
            <label htmlFor="codigo" className="rotulo">Código de 6 números</label>
            <input id="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={8}
              className="campo text-center text-2xl tracking-[0.4em]" placeholder="••••••"
              value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} autoFocus />
          </div>
          {erro && <Aviso>{erro}</Aviso>}
          <button className="btn-principal w-full" disabled={enviando}>{enviando ? 'Conferindo…' : 'Entrar'}</button>
          <div className="flex justify-between">
            <button type="button" className="btn-texto" onClick={() => { setEtapa('email'); setCodigo(''); setErro(''); setInfo('') }}>Trocar e-mail</button>
            <button type="button" className="btn-texto" disabled={enviando} onClick={() => pedirCodigo()}>Enviar de novo</button>
          </div>
        </form>
      )}
    </main>
  )
}
