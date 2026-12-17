// Opções do registro de desconforto, com os nomes que aparecem na tela.
import type { Onde, RespostaAutomatica } from './tipos'

export const ONDE: { valor: Onde; rotulo: string }[] = [
  { valor: 'relacionamento', rotulo: 'Relacionamento' },
  { valor: 'filhos', rotulo: 'Filhos' },
  { valor: 'familia', rotulo: 'Família' },
  { valor: 'trabalho', rotulo: 'Trabalho' },
  { valor: 'amizades', rotulo: 'Amizades' },
  { valor: 'comigo', rotulo: 'Comigo mesma' },
  { valor: 'outro', rotulo: 'Outro' },
]

export const RESPOSTAS: { valor: RespostaAutomatica; rotulo: string }[] = [
  { valor: 'explodir', rotulo: 'Explodi' },
  { valor: 'calar', rotulo: 'Me calei' },
  { valor: 'controlar', rotulo: 'Tentei controlar' },
  { valor: 'procrastinar', rotulo: 'Adiei' },
  { valor: 'desistir', rotulo: 'Desisti' },
  { valor: 'aprovacao', rotulo: 'Busquei aprovação' },
  { valor: 'outra', rotulo: 'Outra' },
]

export const EMOCOES = ['Raiva', 'Tristeza', 'Medo', 'Ansiedade', 'Culpa', 'Frustração', 'Insegurança', 'Vergonha', 'Cansaço']

export const CORPO = ['Peito', 'Garganta', 'Estômago', 'Rosto quente', 'Ombros', 'Mãos', 'Cabeça', 'Respiração curta']

export function rotuloOnde(v: string): string {
  if (v === 'marido') return 'Relacionamento'
  return ONDE.find((o) => o.valor === v)?.rotulo ?? v
}

export function rotuloResposta(v: string | null): string {
  return RESPOSTAS.find((o) => o.valor === v)?.rotulo ?? ''
}
