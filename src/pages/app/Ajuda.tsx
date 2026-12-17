import { useState } from 'react'
import { Link } from 'react-router-dom'
import { chamarFuncao } from '../../lib/api'

const CONTATOS = [
  { nome: 'CVV', descricao: 'Apoio emocional, 24 horas', numero: '188' },
  { nome: 'SAMU', descricao: 'Urgência médica', numero: '192' },
  { nome: 'Polícia', descricao: 'Em perigo', numero: '190' },
]

export default function Ajuda() {
  const [estado, setEstado] = useState<'pergunta' | 'enviando' | 'avisada' | 'falhou'>('pergunta')

  async function avisar() {
    setEstado('enviando')
    try {
      await chamarFuncao('alerta', { tipo: 'ajuda' })
      setEstado('avisada')
    } catch {
      setEstado('falhou')
    }
  }

  if (estado === 'pergunta' || estado === 'enviando')
    return (
      <div className="space-y-5 py-4">
        <h1 className="text-3xl font-semibold">Precisa de ajuda?</h1>
        <p className="text-[17px]">Se você confirmar, a Sarah recebe um aviso agora mesmo.</p>
        <button className="btn-principal w-full py-5 text-lg" onClick={avisar} disabled={estado === 'enviando'}>
          {estado === 'enviando' ? 'Avisando…' : 'Sim, avisar a Sarah'}
        </button>
        <Link to="/app" className="btn-secundario w-full">Voltar</Link>
        <p className="pt-2 text-sm text-suave">Em risco imediato, não espere: ligue para o CVV (188), o SAMU (192) ou a Polícia (190).</p>
      </div>
    )

  return (
    <div className="surgir space-y-5 py-4">
      {estado === 'avisada' ? (
        <div className="rounded-3xl bg-ambar-claro p-5 text-center">
          <h1 className="text-2xl font-semibold">A Sarah foi avisada.</h1>
          <p className="mt-1 text-suave">Respire devagar. Você não está sozinha.</p>
        </div>
      ) : (
        <div className="rounded-3xl border border-vermelho/40 bg-vermelho/10 p-5 text-center">
          <h1 className="text-2xl font-semibold">Não conseguimos avisar a Sarah agora.</h1>
          <p className="mt-1">Confira a internet e tente de novo, ou fale com ela por outro meio.</p>
          <button className="btn-secundario mt-3" onClick={avisar}>Tentar de novo</button>
        </div>
      )}

      <div>
        <p className="mb-3 font-semibold">Em risco imediato, ligue para um destes números:</p>
        <ul className="space-y-3">
          {CONTATOS.map((c) => (
            <li key={c.numero}>
              <a href={`tel:${c.numero}`} className="cartao flex items-center justify-between py-4 hover:border-ambar">
                <span>
                  <span className="block text-lg font-semibold">{c.nome}</span>
                  <span className="text-sm text-suave">{c.descricao}</span>
                </span>
                <span className="rounded-2xl bg-ambar px-4 py-2 text-xl font-semibold text-white dark:text-fundo">📞 {c.numero}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <Link to="/app" className="btn-texto w-full">Voltar ao início</Link>
    </div>
  )
}
