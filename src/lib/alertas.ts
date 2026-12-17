// Textos dos alertas: os mesmos no painel e nas notificações.
// Sem detalhes sensíveis.
export type Tipo = 'ajuda' | 'reacao5' | 'sem_checkin' | 'energia_baixa' | 'semana_acima' | 'resumo'

export function textoDoAlerta(tipo: Tipo, nome: string): string {
  switch (tipo) {
    case 'ajuda': return `${nome} pediu ajuda`
    case 'reacao5': return `${nome} registrou um desconforto muito intenso`
    case 'sem_checkin': return `${nome} está há 2 dias sem check-in`
    case 'energia_baixa': return `${nome} teve 3 dias de energia baixa`
    case 'semana_acima': return `${nome} fechou a semana acima do ponto de partida`
    case 'resumo': return 'O resumo da semana está pronto'
  }
}

/** 'reacao5' = registro com intensidade 5 (o nome interno vem da primeira versão). */
/** Alertas que deixam a paciente em vermelho enquanto não forem lidos. */
export const TIPOS_URGENTES: Tipo[] = ['ajuda', 'reacao5']
