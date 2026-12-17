import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { buscarTudo, supabase } from '../../lib/supabase'
import { usePainel } from './AreaPainel'
import { TIPOS_URGENTES } from '../../lib/alertas'
import { formatarDia, hojeSP } from '../../lib/datas'
import { calcularSequencia, emContinuidade, semanaAtual, statusDaPaciente, TOTAL_SEMANAS, type Cor } from '../../lib/progresso'
import type { Registro, Checkin } from '../../lib/tipos'
import AtivarNotificacoes from '../../components/AtivarNotificacoes'
import { Carregando } from '../../components/ui'

type CheckinLeve = Pick<Checkin, 'patient_id' | 'date' | 'energy' | 'practice_done'>
type RegistroLeve = Pick<Registro, 'patient_id' | 'created_at' | 'reaction_size' | 'used_script'>

const ORDEM: Record<Cor, number> = { vermelho: 0, amarelo: 1, verde: 2 }
export const CORES: Record<Cor, { ponto: string; rotulo: string }> = {
  vermelho: { ponto: 'bg-vermelho', rotulo: 'Atenção' },
  amarelo: { ponto: 'bg-amarelo', rotulo: 'Observar' },
  verde: { ponto: 'bg-verde', rotulo: 'Tudo bem' },
}

export default function Lista() {
  const { pacientes, alertas, carregando } = usePainel()
  const [checkins, setCheckins] = useState<CheckinLeve[] | null>(null)
  const [registros, setRegistros] = useState<RegistroLeve[] | null>(null)
  const [verArquivadas, setVerArquivadas] = useState(false)
  const hoje = hojeSP()

  useEffect(() => {
    Promise.all([
      buscarTudo<CheckinLeve>((de, ate) =>
        supabase.from('checkins').select('patient_id,date,energy,practice_done').order('date', { ascending: false }).order('id').range(de, ate)),
      buscarTudo<RegistroLeve>((de, ate) =>
        supabase.from('fights').select('patient_id,created_at,reaction_size,used_script').order('id').range(de, ate)),
    ]).then(([c, b]) => {
      setCheckins(c)
      setRegistros(b)
    }).catch(() => {
      setCheckins([])
      setRegistros([])
    })
  }, [pacientes])

  const linhas = useMemo(() => {
    if (!checkins || !registros) return []
    return pacientes
      .filter((p) => p.archived === verArquivadas)
      .map((p) => {
        const meus = checkins.filter((c) => c.patient_id === p.id)
        const meusRegistros = registros.filter((b) => b.patient_id === p.id)
        const status = statusDaPaciente({
          inicio: p.start_date,
          hoje,
          pontoDePartida: p.baseline_small_fights,
          checkins: meus,
          registros: meusRegistros,
          alertaUrgenteNaoLido: alertas.some((a) => a.patient_id === p.id && TIPOS_URGENTES.includes(a.type)),
        })
        return {
          p,
          status,
          semana: emContinuidade(p.start_date, hoje) ? 'Continuidade' : `Semana ${semanaAtual(p.start_date, hoje)} de ${TOTAL_SEMANAS}`,
          sequencia: calcularSequencia(meus.map((c) => c.date), hoje),
          ultimo: meus[0]?.date ?? null,
        }
      })
      .sort((a, b) => ORDEM[a.status.cor] - ORDEM[b.status.cor] || a.p.name.localeCompare(b.p.name))
  }, [pacientes, checkins, registros, alertas, verArquivadas, hoje])

  if (carregando || !checkins) return <Carregando />

  return (
    <div className="space-y-5">
      <AtivarNotificacoes compacto />

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold">{verArquivadas ? 'Pacientes arquivadas' : 'Pacientes'}</h1>
          <p className="text-sm text-suave">{linhas.length} {linhas.length === 1 ? 'paciente' : 'pacientes'}</p>
        </div>
        <button className="btn-texto text-sm" onClick={() => setVerArquivadas(!verArquivadas)}>
          {verArquivadas ? 'Ver ativas' : 'Ver arquivadas'}
        </button>
      </div>

      {linhas.length === 0 ? (
        <div className="cartao text-center">
          <p className="text-suave">{verArquivadas ? 'Nenhuma paciente arquivada.' : 'Nenhuma paciente ainda.'}</p>
          {!verArquivadas && <Link to="/painel/cadastrar" className="btn-principal mt-4">Cadastrar a primeira paciente</Link>}
        </div>
      ) : (
        <ul className="space-y-2">
          {linhas.map(({ p, status, semana, sequencia, ultimo }) => (
            <li key={p.id}>
              <Link to={`/painel/paciente/${p.id}`} className="cartao flex items-center gap-4 p-4 hover:border-ambar">
                <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${CORES[status.cor].ponto}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-sm text-suave">
                    {semana} · {sequencia} {sequencia === 1 ? 'dia seguido' : 'dias seguidos'} · último check-in: {ultimo ? formatarDia(ultimo) : 'nenhum'}
                  </p>
                  {status.motivos.length > 0 && <p className="text-sm font-medium">{status.motivos.join(' · ')}</p>}
                </div>
                <span className="hidden text-sm text-suave sm:block">{CORES[status.cor].rotulo}</span>
                <span className="text-suave" aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
