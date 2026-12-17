import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { usePaciente } from './dados'
import { Aviso, Chama } from '../../components/ui'

export default function Consentimento() {
  const { paciente, recarregar } = usePaciente()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  async function aceitar() {
    setSalvando(true)
    const { error } = await supabase.from('patients').update({ consent_at: new Date().toISOString() }).eq('id', paciente!.id)
    if (error) {
      setErro('Não conseguimos salvar agora. Tente de novo.')
      setSalvando(false)
      return
    }
    await recarregar()
  }

  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <Chama className="h-12 w-12" />
      <h1 className="mt-3 text-3xl font-semibold">Boas-vindas, {paciente?.name.split(' ')[0]}</h1>
      <p className="mt-2 text-suave">Antes de começar, leia com calma como seus dados são cuidados.</p>

      <div className="cartao mt-6 space-y-4 text-[15px] leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold">O que fica guardado</h2>
          <p>Seu nome e e-mail, os check-ins do dia (prática, se houve desconforto e sua energia), os desconfortos que você registrar, a transformação que você deseja e os selos que ganhar.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold">Quem vê</h2>
          <p>Só a Sarah. Ninguém mais tem acesso aos seus registros.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold">Para que serve</h2>
          <p>Para acompanhar sua evolução no Ilumine, reunir as evidências da sua transformação e preparar os nossos encontros semanais.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold">Exclusão</h2>
          <p>Você pode pedir à Sarah, a qualquer momento, que apague todos os seus dados.</p>
        </section>
        <section className="rounded-2xl bg-ambar-claro p-4">
          <h2 className="text-lg font-semibold">Importante</h2>
          <p>O Ilumine não substitui acompanhamento médico, psicológico ou psiquiátrico. Este app também não é um canal de emergência: em risco imediato, ligue para o CVV (188), o SAMU (192) ou a Polícia (190).</p>
        </section>
      </div>

      {erro && <div className="mt-4"><Aviso>{erro}</Aviso></div>}
      <button className="btn-principal mt-6 w-full" onClick={aceitar} disabled={salvando}>
        {salvando ? 'Salvando…' : 'Aceito'}
      </button>
    </main>
  )
}
