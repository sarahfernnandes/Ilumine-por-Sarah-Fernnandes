import { admin, emailDaTerapeuta, erro, eTerapeuta, faltaConfiguracao, json, usuarioDoPedido } from '../lib/servidor'

export default async (req: Request) => {
  if (req.method !== 'POST') return erro('Método não permitido.', 405)
  const falta = faltaConfiguracao()
  if (falta) return erro(falta, 500)

  const user = await usuarioDoPedido(req)
  if (!(await eTerapeuta(user))) return erro('Só o acesso do painel pode cadastrar clientes.', 403)

  let corpo: { name?: string; email?: string; start_date?: string }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Dados inválidos.')
  }
  const nome = (corpo.name || '').trim()
  const email = (corpo.email || '').trim().toLowerCase()
  const inicio = (corpo.start_date || '').trim()
  if (!nome) return erro('Escreva o nome da cliente.')
  if (!/^\S+@\S+\.\S+$/.test(email)) return erro('Confira o e-mail.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || Number.isNaN(Date.parse(inicio))) return erro('Confira a data de início.')
  if (email === (await emailDaTerapeuta())) return erro('Esse é o seu e-mail de acesso ao painel.')

  const { data: existente } = await admin.from('patients').select('id').eq('email', email).maybeSingle()
  if (existente) return erro('Já existe uma cliente com esse e-mail.', 409)

  let id: string | null = null
  let criadaAgora = false
  const { data: criado, error: erroCriar } = await admin.auth.admin.createUser({ email, email_confirm: true })
  if (criado?.user) {
    id = criado.user.id
    criadaAgora = true
  } else {
    // A conta pode já existir (por exemplo, de um cadastro anterior que não terminou)
    for (let pagina = 1; pagina <= 20 && !id; pagina++) {
      const { data } = await admin.auth.admin.listUsers({ page: pagina, perPage: 1000 })
      const achado = data?.users.find((u) => u.email?.toLowerCase() === email)
      if (achado) id = achado.id
      if (!data || data.users.length < 1000) break
    }
    if (!id) {
      console.error('createUser falhou', erroCriar)
      return erro('Não foi possível criar o acesso. Tente de novo.', 500)
    }
  }

  const { error: erroPaciente } = await admin.from('patients').insert({ id, name: nome, email, start_date: inicio })
  if (erroPaciente) {
    console.error('insert patients falhou', erroPaciente)
    if (criadaAgora) await admin.auth.admin.deleteUser(id)
    return erro('Não foi possível salvar a cliente. Tente de novo.', 500)
  }
  return json({ id })
}
