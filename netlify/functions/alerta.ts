import { textoDoAlerta } from '../../src/lib/alertas.ts'
import {
  admin, configuracoes, criarAlerta, enviarPush, erro, faltaConfiguracao, json, primeiroNome, usuarioDoPedido,
} from '../lib/servidor'

export default async (req: Request) => {
  if (req.method !== 'POST') return erro('Método não permitido.', 405)
  const falta = faltaConfiguracao()
  if (falta) return erro(falta, 500)

  const user = await usuarioDoPedido(req)
  if (!user) return erro('Entre no app de novo.', 401)

  const { data: paciente } = await admin.from('patients').select('id,name,archived').eq('id', user.id).maybeSingle()
  if (!paciente || paciente.archived) return erro('Acesso não encontrado.', 403)

  let corpo: { tipo?: string; briga_id?: string }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Dados inválidos.')
  }

  const config = await configuracoes()
  const nome = primeiroNome(paciente.name)

  if (corpo.tipo === 'ajuda') {
    await criarAlerta(paciente.id, 'ajuda')
    if (config.notify_help) {
      await enviarPush({ corpo: textoDoAlerta('ajuda', nome), url: `/painel/paciente/${paciente.id}`, tag: `ajuda-${paciente.id}` })
    }
    return json({ ok: true })
  }

  if (corpo.tipo === 'reacao5') {
    // Confere no banco que o registro existe, é dela, tem reação 5 e é recente
    const { data: briga } = await admin.from('fights').select('id,reaction_size,created_at')
      .eq('id', corpo.briga_id || '').eq('patient_id', paciente.id).maybeSingle()
    const recente = briga && Date.now() - new Date(briga.created_at).getTime() < 24 * 60 * 60 * 1000
    if (!briga || briga.reaction_size !== 5 || !recente) return erro('Registro não confere.', 400)
    const criado = await criarAlerta(paciente.id, 'reacao5')
    if (criado && config.notify_reaction5) {
      await enviarPush({ corpo: textoDoAlerta('reacao5', nome), url: `/painel/paciente/${paciente.id}`, tag: `reacao5-${paciente.id}` })
    }
    return json({ ok: true })
  }

  return erro('Tipo de alerta desconhecido.')
}
