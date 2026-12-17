export type Tamanho = 'pequena' | 'media' | 'grande'
export type Onde = 'relacionamento' | 'filhos' | 'familia' | 'trabalho' | 'amizades' | 'comigo' | 'outro' | 'marido'
export type RespostaAutomatica = 'explodir' | 'calar' | 'controlar' | 'procrastinar' | 'desistir' | 'aprovacao' | 'outra'
export type TipoAlerta = 'ajuda' | 'reacao5' | 'sem_checkin' | 'energia_baixa' | 'semana_acima' | 'resumo'

export interface Configuracoes {
  id: number
  therapist_email: string
  default_practice_minutes: number
  notify_help: boolean
  notify_reaction5: boolean
  notify_no_checkin: boolean
  notify_low_energy: boolean
  notify_week_above: boolean
  notify_weekly_summary: boolean
}

export interface Paciente {
  id: string
  name: string
  email: string
  start_date: string
  baseline_small_fights: number | null
  practice_minutes: number | null
  consent_at: string | null
  transformation_goal: string | null
  archived: boolean
  created_at: string
}

export interface Semana {
  number: number
  stage: string
  title: string
  task: string
  practice: string
}

export interface Checkin {
  id: string
  patient_id: string
  date: string
  practice_done: boolean
  had_fight: boolean
  energy: number
  created_at: string
}

/** Registro de desconforto (tabela "fights"). */
export interface Registro {
  id: string
  patient_id: string
  created_at: string
  /** onde aconteceu */
  with_whom: Onde
  what_happened: string
  /** o que sentiu (emoções separadas por vírgula) */
  emotion: string
  /** onde sentiu no corpo */
  body_signal: string
  /** intensidade do desconforto, 1 a 5 */
  reaction_size: number
  /** pensamento que veio */
  first_thought: string
  automatic_response: RespostaAutomatica | null
  /** experimentou uma resposta diferente: é uma evidência */
  used_script: boolean
  /** o que fez de diferente, ou a ação que aproxima do que deseja viver */
  new_action: string
  /** só nos registros da primeira versão */
  situation_size: Tamanho | null
}

export interface Recado {
  id: string
  patient_id: string
  week: number
  text: string
  created_at: string
}

export interface Nota {
  id: string
  patient_id: string
  text: string
  created_at: string
}

export interface Selo {
  patient_id: string
  code: string
  earned_at: string
}

export interface Alerta {
  id: string
  patient_id: string | null
  type: TipoAlerta
  detail: string | null
  created_at: string
  read_at: string | null
}
