import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

type Papel = 'terapeuta' | 'paciente' | null

interface EstadoAuth {
  carregando: boolean
  sessao: Session | null
  papel: Papel
  sair: () => Promise<void>
}

const Contexto = createContext<EstadoAuth>({ carregando: true, sessao: null, papel: null, sair: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [papel, setPapel] = useState<Papel>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let ativo = true
    async function definir(s: Session | null) {
      if (!s) {
        if (ativo) { setSessao(null); setPapel(null); setCarregando(false) }
        return
      }
      const { data } = await supabase.rpc('is_therapist')
      if (!ativo) return
      setSessao(s)
      setPapel(data === true ? 'terapeuta' : 'paciente')
      setCarregando(false)
    }
    supabase.auth.getSession().then(({ data }) => definir(data.session))
    const { data: escuta } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') {
        setCarregando(true)
        // fora do callback, como recomenda o Supabase
        setTimeout(() => definir(s), 0)
      } else if (evento === 'TOKEN_REFRESHED') {
        setSessao(s)
      }
    })
    return () => {
      ativo = false
      escuta.subscription.unsubscribe()
    }
  }, [])

  async function sair() {
    await supabase.auth.signOut()
  }

  return <Contexto.Provider value={{ carregando, sessao, papel, sair }}>{children}</Contexto.Provider>
}

export function useAuth() {
  return useContext(Contexto)
}
