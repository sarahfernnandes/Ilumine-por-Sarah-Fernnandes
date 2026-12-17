import { admin, erro, eTerapeuta, faltaConfiguracao, json, usuarioDoPedido } from '../lib/servidor'

export default async (req: Request) => {
  if (req.method !== 'POST') return erro('Método não permitido.', 405)
  const falta = faltaConfiguracao()
  if (falta) return erro(falta, 500)

  const user = await usuarioDoPedido(req)
  if (!(await eTerapeuta(user))) return erro('Só o acesso do painel pode excluir clientes.', 403)

  let corpo: { patient_id?: string }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Dados inválidos.')
  }
  const id = corpo.patient_id || ''
  const { data: paciente } = await admin.from('patients').select('id').eq('id', id).maybeSingle()
  if (!paciente) return erro('Cliente não encontrada.', 404)

  // Apagar a conta apaga em cascata todos os dados da paciente
  const { error } = await admin.auth.admin.deleteUser(id)
  if (error) {
    console.error('deleteUser falhou', error)
    return erro('Não foi possível excluir agora. Tente de novo.', 500)
  }
  // Garantia, caso a cascata não tenha ocorrido
  await admin.from('patients').delete().eq('id', id)
  return json({ ok: true })
}
