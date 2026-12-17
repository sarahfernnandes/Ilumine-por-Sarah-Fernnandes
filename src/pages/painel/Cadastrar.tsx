import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { chamarFuncao } from '../../lib/api'
import { hojeSP } from '../../lib/datas'
import { usePainel } from './AreaPainel'
import { Aviso } from '../../components/ui'

export default function Cadastrar() {
  const { recarregar } = usePainel()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [inicio, setInicio] = useState(hojeSP())
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [criada, setCriada] = useState<{ id: string; nome: string } | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (!nome.trim()) return setErro('Escreva o nome da paciente.')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro('Confira o e-mail.')
    if (!inicio) return setErro('Escolha a data de início.')
    setEnviando(true)
    try {
      const r = await chamarFuncao<{ id: string }>('cadastrar-paciente', { name: nome.trim(), email: email.trim().toLowerCase(), start_date: inicio })
      setCriada({ id: r.id, nome: nome.trim() })
      setNome(''); setEmail(''); setInicio(hojeSP())
      await recarregar()
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-3xl font-semibold">Cadastrar paciente</h1>
      {criada && (
        <Aviso tipo="ok">
          {criada.nome} foi cadastrada. Avise que ela já pode entrar no app com o e-mail dela.{' '}
          <Link className="underline" to={`/painel/paciente/${criada.id}`}>Abrir ficha</Link>
        </Aviso>
      )}
      <form onSubmit={enviar} className="cartao space-y-4">
        <div>
          <label className="rotulo" htmlFor="nome">Nome</label>
          <input id="nome" className="campo" autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input id="email" type="email" inputMode="email" autoComplete="off" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="inicio">Data de início</label>
          <input id="inicio" type="date" className="campo" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          <p className="mt-1 text-xs text-suave">A semana 1 começa nesta data.</p>
        </div>
        {erro && <Aviso>{erro}</Aviso>}
        <button className="btn-principal w-full" disabled={enviando}>{enviando ? 'Cadastrando…' : 'Cadastrar'}</button>
      </form>
    </div>
  )
}
