// Cria a conta da terapeuta no Supabase e grava o e-mail dela nas configurações.
// Uso: npm run setup:terapeuta
import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
const email = (process.env.THERAPIST_EMAIL || '').trim().toLowerCase()

function parar(msg: string): never {
  console.error(`\n✗ ${msg}\n`)
  process.exit(1)
}

if (!url || url.includes('SEU-PROJETO')) parar('Preencha VITE_SUPABASE_URL no arquivo .env')
if (!chave || chave.startsWith('cole-aqui')) parar('Preencha SUPABASE_SERVICE_ROLE_KEY no arquivo .env')
if (!/^\S+@\S+\.\S+$/.test(email) || email.includes('exemplo.com')) parar('Preencha THERAPIST_EMAIL no arquivo .env com o seu e-mail')

const admin = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })

const { error: erroTabela } = await admin.from('app_settings').select('id').eq('id', 1).single()
if (erroTabela) parar('Não encontrei as tabelas. Rode primeiro o arquivo supabase/schema.sql no SQL Editor do Supabase.')

const { error: erroCriar } = await admin.auth.admin.createUser({ email, email_confirm: true })
if (erroCriar) {
  const jaExiste = /already|exists|registered/i.test(erroCriar.message)
  if (!jaExiste) parar(`Não consegui criar a conta: ${erroCriar.message}`)
  console.log(`• A conta ${email} já existia. Tudo certo.`)
} else {
  console.log(`✓ Conta criada para ${email}`)
}

const { error: erroConfig } = await admin.from('app_settings').update({ therapist_email: email }).eq('id', 1)
if (erroConfig) parar(`Não consegui gravar o e-mail nas configurações: ${erroConfig.message}`)
console.log('✓ E-mail da terapeuta gravado nas configurações')
console.log('\nPronto! Agora você pode entrar no painel com esse e-mail.\n')
