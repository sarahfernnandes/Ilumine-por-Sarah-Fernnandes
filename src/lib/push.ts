import { supabase } from './supabase'

const CHAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

export function suportaPush(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function eIphone(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function abertoPeloIcone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
}

function base64ParaBytes(base64: string): Uint8Array {
  const preenchido = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const bruto = atob(preenchido)
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0))
}

export async function inscricaoAtual(): Promise<PushSubscription | null> {
  if (!suportaPush()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

export async function ativarNotificacoes(): Promise<void> {
  if (!suportaPush()) throw new Error('Este navegador não aceita notificações. No iPhone, abra o painel pelo ícone da tela inicial.')
  if (!CHAVE_PUBLICA) throw new Error('Falta a chave das notificações na configuração do site (VITE_VAPID_PUBLIC_KEY).')
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') throw new Error('As notificações foram bloqueadas. Libere nas configurações do navegador e tente de novo.')
  const reg = await navigator.serviceWorker.ready
  let inscricao = await reg.pushManager.getSubscription()
  if (!inscricao) {
    inscricao = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ParaBytes(CHAVE_PUBLICA) as BufferSource })
  }
  const json = inscricao.toJSON()
  const { data } = await supabase.auth.getUser()
  const { error } = await supabase.from('push_subscriptions').upsert(
    { user_id: data.user!.id, endpoint: json.endpoint!, p256dh: json.keys!.p256dh, auth: json.keys!.auth },
    { onConflict: 'endpoint' },
  )
  if (error) throw new Error('Não conseguimos guardar a inscrição. Tente de novo.')
}
