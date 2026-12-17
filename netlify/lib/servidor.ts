// Ferramentas usadas pelas funções da Netlify. Roda só no servidor.
import { createClient, type User } from '@supabase/supabase-js'
import webpush from 'web-push'

const URL_SUPABASE = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
const CHAVE_SERVICO = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

export const admin = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
})

export function json(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}

export function erro(mensagem: string, status = 400): Response {
  return json({ erro: mensagem }, status)
}

export function faltaConfiguracao(): string | null {
  if (!URL_SUPABASE || !CHAVE_SERVICO) return 'O servidor ainda não tem as chaves do Supabase configuradas na Netlify.'
  return null
}

/** Confere o login enviado pelo app. */
export async function usuarioDoPedido(req: Request): Promise<User | null> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return null
  return data.user
}

export async function emailDaTerapeuta(): Promise<string> {
  const { data } = await admin.from('app_settings').select('therapist_email').eq('id', 1).maybeSingle()
  return (data?.therapist_email || process.env.THERAPIST_EMAIL || '').trim().toLowerCase()
}

export async function eTerapeuta(user: User | null): Promise<boolean> {
  if (!user?.email) return false
  const email = await emailDaTerapeuta()
  return email !== '' && user.email.toLowerCase() === email
}

export interface Configuracoes {
  notify_help: boolean
  notify_reaction5: boolean
  notify_no_checkin: boolean
  notify_low_energy: boolean
  notify_week_above: boolean
  notify_weekly_summary: boolean
}

export async function configuracoes(): Promise<Configuracoes> {
  const { data } = await admin.from('app_settings').select('*').eq('id', 1).single()
  return data as Configuracoes
}

/** Cria o alerta sem repetir no mesmo dia. Devolve true se foi criado agora. */
export async function criarAlerta(pacienteId: string | null, tipo: string, detalhe?: string): Promise<boolean> {
  const { data, error } = await admin.rpc('criar_alerta', { p_patient: pacienteId, p_type: tipo, p_detail: detalhe ?? null })
  if (error) throw error
  return data !== null
}

/** Envia o aviso para todos os aparelhos em que a Sarah ativou as notificações. */
export async function enviarPush(aviso: { titulo?: string; corpo: string; url: string; tag?: string }): Promise<number> {
  const publica = process.env.VITE_VAPID_PUBLIC_KEY
  const privada = process.env.VAPID_PRIVATE_KEY
  const assunto = process.env.VAPID_SUBJECT || 'mailto:contato@exemplo.com'
  if (!publica || !privada) {
    console.warn('Chaves VAPID ausentes: notificação não enviada.')
    return 0
  }
  webpush.setVapidDetails(assunto, publica, privada)

  const { data: inscricoes } = await admin.from('push_subscriptions').select('id,endpoint,p256dh,auth')
  const conteudo = JSON.stringify({ titulo: aviso.titulo ?? 'Ilumine', corpo: aviso.corpo, url: aviso.url, tag: aviso.tag })
  let enviados = 0
  await Promise.all(
    (inscricoes ?? []).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, conteudo, { TTL: 60 * 60 * 24 })
        enviados++
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) {
          await admin.from('push_subscriptions').delete().eq('id', s.id)
        } else {
          console.error('Falha ao enviar notificação', status, (e as Error).message)
        }
      }
    }),
  )
  return enviados
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] || nome
}
