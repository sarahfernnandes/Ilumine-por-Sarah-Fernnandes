import { supabase } from './supabase'

/** Chama uma função da Netlify enviando o login de quem está usando o app. */
export async function chamarFuncao<T = unknown>(nome: string, corpo: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  const resp = await fetch(`/.netlify/functions/${nome}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(corpo),
  })
  let json: { erro?: string } & Record<string, unknown> = {}
  try {
    json = await resp.json()
  } catch {
    /* resposta vazia */
  }
  if (!resp.ok) throw new Error(json.erro || 'Não foi possível concluir agora. Tente de novo em instantes.')
  return json as T
}
