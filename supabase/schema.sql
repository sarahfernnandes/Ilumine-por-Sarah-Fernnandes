-- =====================================================================
-- ILUMINE · banco de dados
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em "Run".
-- Pode rodar quantas vezes quiser: nada é duplicado e as semanas que a
-- Sarah já editou no painel NÃO são sobrescritas.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Data de hoje no fuso de Brasília
-- ---------------------------------------------------------------------
create or replace function public.hoje_sp()
returns date
language sql
stable
as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- ---------------------------------------------------------------------
-- TABELAS
-- ---------------------------------------------------------------------

create table if not exists public.app_settings (
  id                       int primary key default 1 check (id = 1),
  therapist_email          text not null default '',
  default_practice_minutes int not null default 5 check (default_practice_minutes between 1 and 120),
  notify_help              boolean not null default true,
  notify_reaction5         boolean not null default true,
  notify_no_checkin        boolean not null default true,
  notify_low_energy        boolean not null default true,
  notify_week_above        boolean not null default true,
  notify_weekly_summary    boolean not null default true
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.patients (
  id                    uuid primary key references auth.users (id) on delete cascade,
  name                  text not null,
  email                 text not null unique,
  start_date            date not null default public.hoje_sp(),
  baseline_small_fights int check (baseline_small_fights >= 0),
  practice_minutes      int check (practice_minutes between 1 and 120),
  consent_at            timestamptz,
  archived              boolean not null default false,
  created_at            timestamptz not null default now()
);
-- A transformação que a paciente deseja viver (definida com a Sarah)
alter table public.patients add column if not exists transformation_goal text;
comment on column public.patients.baseline_small_fights is 'Ponto de partida: respostas no automático por semana';

create table if not exists public.weeks (
  number   int primary key check (number between 1 and 8),
  stage    text not null,
  title    text not null,
  task     text not null,
  practice text not null
);

create table if not exists public.checkins (
  id            uuid primary key default gen_random_uuid(),
  patient_id    uuid not null references public.patients (id) on delete cascade,
  date          date not null default public.hoje_sp(),
  practice_done boolean not null,
  had_fight     boolean not null,
  energy        int not null check (energy between 1 and 5),
  created_at    timestamptz not null default now(),
  unique (patient_id, date)
);

-- Registros de desconforto. (O nome interno "fights" vem da primeira versão do app.)
--   with_whom          onde aconteceu
--   reaction_size      intensidade do desconforto (1 a 5)
--   first_thought      pensamento que veio
--   automatic_response resposta automática
--   used_script        experimentou uma resposta diferente (uma evidência)
--   new_action         o que fez de diferente / a ação que aproxima do que deseja viver
create table if not exists public.fights (
  id                 uuid primary key default gen_random_uuid(),
  patient_id         uuid not null references public.patients (id) on delete cascade,
  created_at         timestamptz not null default now(),
  with_whom          text not null,
  what_happened      text not null default '',
  situation_size     text,
  reaction_size      int not null check (reaction_size between 1 and 5),
  first_thought      text not null default '',
  used_script        boolean not null default false
);
alter table public.fights add column if not exists emotion text not null default '';
alter table public.fights add column if not exists body_signal text not null default '';
alter table public.fights add column if not exists automatic_response text;
alter table public.fights add column if not exists new_action text not null default '';
alter table public.fights alter column situation_size drop not null;
alter table public.fights drop constraint if exists fights_situation_size_check;
alter table public.fights add constraint fights_situation_size_check
  check (situation_size is null or situation_size in ('pequena', 'media', 'grande'));
alter table public.fights drop constraint if exists fights_with_whom_check;
alter table public.fights add constraint fights_with_whom_check
  check (with_whom in ('relacionamento', 'filhos', 'familia', 'trabalho', 'amizades', 'comigo', 'outro', 'marido'));
alter table public.fights drop constraint if exists fights_automatic_response_check;
alter table public.fights add constraint fights_automatic_response_check
  check (automatic_response is null or automatic_response in
         ('explodir', 'calar', 'controlar', 'procrastinar', 'desistir', 'aprovacao', 'outra'));

create table if not exists public.weekly_messages (
  id         uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  week       int not null check (week between 1 and 8),
  text       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.private_notes (
  id         uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  text       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.badges (
  patient_id uuid not null references public.patients (id) on delete cascade,
  code       text not null,
  earned_at  timestamptz not null default now(),
  primary key (patient_id, code)
);

create table if not exists public.alerts (
  id         uuid primary key default gen_random_uuid(),
  -- vazio (nulo) no alerta de 'resumo', que vale para todas as pacientes
  patient_id uuid references public.patients (id) on delete cascade,
  type       text not null check (type in ('ajuda', 'reacao5', 'sem_checkin', 'energia_baixa', 'semana_acima', 'resumo')),
  detail     text,
  alert_date date not null default public.hoje_sp(),
  created_at timestamptz not null default now(),
  read_at    timestamptz
);

create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------
create index if not exists checkins_paciente_data on public.checkins (patient_id, date desc);
create index if not exists fights_paciente_data on public.fights (patient_id, created_at desc);
create index if not exists recados_paciente_data on public.weekly_messages (patient_id, created_at desc);
create index if not exists notas_paciente_data on public.private_notes (patient_id, created_at desc);
create index if not exists alertas_data on public.alerts (created_at desc);
create index if not exists alertas_paciente on public.alerts (patient_id);
create index if not exists push_usuario on public.push_subscriptions (user_id);

-- Mesmo tipo de alerta, mesma paciente, mesmo dia: só uma vez (menos 'ajuda').
create unique index if not exists alertas_um_por_dia
  on public.alerts (coalesce(patient_id, '00000000-0000-0000-0000-000000000000'::uuid), type, alert_date)
  where type <> 'ajuda';

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

-- Verdadeira quando quem está logada é a terapeuta.
create or replace function public.is_therapist()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select s.therapist_email <> ''
            and lower(s.therapist_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
       from public.app_settings s
      where s.id = 1),
    false
  );
$$;

-- A paciente só pode alterar consent_at na própria linha.
create or replace function public.patients_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user <> 'authenticated' or public.is_therapist() then
    return new;
  end if;
  if (new.id, new.name, new.email, new.start_date, new.baseline_small_fights,
      new.practice_minutes, new.archived, new.created_at, new.transformation_goal)
     is distinct from
     (old.id, old.name, old.email, old.start_date, old.baseline_small_fights,
      old.practice_minutes, old.archived, old.created_at, old.transformation_goal) then
    raise exception 'Alteração não permitida';
  end if;
  return new;
end;
$$;

drop trigger if exists patients_guard on public.patients;
create trigger patients_guard
  before update on public.patients
  for each row execute function public.patients_guard();

-- Semana do método (1 a 8) em que uma data cai.
create or replace function public.semana_do_metodo(p_start date, p_dia date)
returns int
language sql
immutable
as $$
  select ((p_dia - p_start) / 7) + 1;
$$;

-- Calcula e grava os selos de uma paciente.
create or replace function public.atualizar_selos(p_patient uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start    date;
  v_baseline int;
  v_hoje     date := public.hoje_sp();
  v_dias     int;
  v_semanas_fechadas int;
begin
  select start_date, baseline_small_fights into v_start, v_baseline
    from public.patients where id = p_patient;
  if not found then
    return;
  end if;
  v_dias := v_hoje - v_start;

  -- Primeiro passo: primeiro check-in
  if exists (select 1 from public.checkins where patient_id = p_patient) then
    insert into public.badges (patient_id, code) values (p_patient, 'primeiro_passo')
      on conflict do nothing;
  end if;

  -- 7 dias seguidos de check-in
  if coalesce((
       select max(qtd) from (
         select count(*) as qtd
           from (select date, date - (row_number() over (order by date))::int as grupo
                   from public.checkins where patient_id = p_patient) d
          group by grupo
       ) g
     ), 0) >= 7 then
    insert into public.badges (patient_id, code) values (p_patient, 'sete_dias')
      on conflict do nothing;
  end if;

  -- Primeira evidência: experimentou uma resposta diferente
  if exists (select 1 from public.fights where patient_id = p_patient and used_script) then
    insert into public.badges (patient_id, code) values (p_patient, 'primeira_evidencia')
      on conflict do nothing;
  end if;

  -- 5 evidências
  if (select count(*) from public.fights where patient_id = p_patient and used_script) >= 5 then
    insert into public.badges (patient_id, code) values (p_patient, 'evidencias_5')
      on conflict do nothing;
  end if;

  -- Etapas concluídas (pelo calendário do método)
  if v_dias >= 14 then
    insert into public.badges (patient_id, code) values (p_patient, 'etapa_1') on conflict do nothing;
  end if;
  if v_dias >= 42 then
    insert into public.badges (patient_id, code) values (p_patient, 'etapa_2') on conflict do nothing;
  end if;
  if v_dias >= 56 then
    insert into public.badges (patient_id, code) values (p_patient, 'etapa_3') on conflict do nothing;
  end if;

  -- Abaixo do ponto de partida: uma semana já fechada com menos respostas
  -- no automático que o ponto de partida
  v_semanas_fechadas := least(8, greatest(0, v_dias / 7));
  if v_baseline is not null and v_semanas_fechadas >= 1 and exists (
       select 1
         from generate_series(1, v_semanas_fechadas) as s(semana)
        where (select count(*) from public.fights f
                where f.patient_id = p_patient
                  and not f.used_script
                  and public.semana_do_metodo(v_start, (f.created_at at time zone 'America/Sao_Paulo')::date) = s.semana
              ) < v_baseline
     ) then
    insert into public.badges (patient_id, code) values (p_patient, 'abaixo_partida')
      on conflict do nothing;
  end if;
end;
$$;

create or replace function public.selos_apos_salvar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.atualizar_selos(new.patient_id);
  return new;
end;
$$;

drop trigger if exists checkins_selos on public.checkins;
create trigger checkins_selos
  after insert or update on public.checkins
  for each row execute function public.selos_apos_salvar();

drop trigger if exists fights_selos on public.fights;
create trigger fights_selos
  after insert or update on public.fights
  for each row execute function public.selos_apos_salvar();

-- Cria um alerta sem repetir o mesmo tipo no mesmo dia.
-- Devolve o id do alerta criado, ou nulo se ele já existia hoje.
create or replace function public.criar_alerta(p_patient uuid, p_type text, p_detail text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.alerts (patient_id, type, detail)
  values (p_patient, p_type, p_detail)
  returning id into v_id;
  return v_id;
exception when unique_violation then
  return null;
end;
$$;

revoke all on function public.criar_alerta(uuid, text, text) from public, anon, authenticated;
grant execute on function public.criar_alerta(uuid, text, text) to service_role;
revoke all on function public.atualizar_selos(uuid) from public, anon, authenticated;
grant execute on function public.atualizar_selos(uuid) to service_role;

-- ---------------------------------------------------------------------
-- REGRAS DE ACESSO (RLS)
-- ---------------------------------------------------------------------
alter table public.app_settings       enable row level security;
alter table public.patients           enable row level security;
alter table public.weeks              enable row level security;
alter table public.checkins           enable row level security;
alter table public.fights             enable row level security;
alter table public.weekly_messages    enable row level security;
alter table public.private_notes      enable row level security;
alter table public.badges             enable row level security;
alter table public.alerts             enable row level security;
alter table public.push_subscriptions enable row level security;

-- Visitantes sem login não acessam nada
revoke all on all tables in schema public from anon;

-- Quem tem login e o servidor do app precisam de permissão nas tabelas.
-- (Projetos novos do Supabase podem não dar isso sozinhos. As regras abaixo,
-- de segurança por linha, continuam decidindo o que cada pessoa vê.)
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- app_settings: todas leem (duração padrão da prática); só a terapeuta altera
drop policy if exists "ler configuracoes" on public.app_settings;
create policy "ler configuracoes" on public.app_settings
  for select to authenticated using (true);
drop policy if exists "terapeuta altera configuracoes" on public.app_settings;
create policy "terapeuta altera configuracoes" on public.app_settings
  for update to authenticated using (public.is_therapist()) with check (public.is_therapist());

-- patients
drop policy if exists "ler paciente" on public.patients;
create policy "ler paciente" on public.patients
  for select to authenticated using (id = auth.uid() or public.is_therapist());
drop policy if exists "alterar paciente" on public.patients;
create policy "alterar paciente" on public.patients
  for update to authenticated
  using (id = auth.uid() or public.is_therapist())
  with check (id = auth.uid() or public.is_therapist());
drop policy if exists "terapeuta cria paciente" on public.patients;
create policy "terapeuta cria paciente" on public.patients
  for insert to authenticated with check (public.is_therapist());
drop policy if exists "terapeuta exclui paciente" on public.patients;
create policy "terapeuta exclui paciente" on public.patients
  for delete to authenticated using (public.is_therapist());

-- weeks
drop policy if exists "ler semanas" on public.weeks;
create policy "ler semanas" on public.weeks
  for select to authenticated using (true);
drop policy if exists "terapeuta edita semanas" on public.weeks;
create policy "terapeuta edita semanas" on public.weeks
  for all to authenticated using (public.is_therapist()) with check (public.is_therapist());

-- checkins
drop policy if exists "ler checkins" on public.checkins;
create policy "ler checkins" on public.checkins
  for select to authenticated using (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "gravar checkin" on public.checkins;
create policy "gravar checkin" on public.checkins
  for insert to authenticated with check (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "alterar checkin" on public.checkins;
create policy "alterar checkin" on public.checkins
  for update to authenticated
  using (patient_id = auth.uid() or public.is_therapist())
  with check (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "terapeuta exclui checkin" on public.checkins;
create policy "terapeuta exclui checkin" on public.checkins
  for delete to authenticated using (public.is_therapist());

-- fights
drop policy if exists "ler brigas" on public.fights;
create policy "ler brigas" on public.fights
  for select to authenticated using (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "gravar briga" on public.fights;
create policy "gravar briga" on public.fights
  for insert to authenticated with check (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "alterar briga" on public.fights;
create policy "alterar briga" on public.fights
  for update to authenticated
  using (patient_id = auth.uid() or public.is_therapist())
  with check (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "terapeuta exclui briga" on public.fights;
create policy "terapeuta exclui briga" on public.fights
  for delete to authenticated using (public.is_therapist());

-- weekly_messages
drop policy if exists "ler recados" on public.weekly_messages;
create policy "ler recados" on public.weekly_messages
  for select to authenticated using (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "terapeuta escreve recados" on public.weekly_messages;
create policy "terapeuta escreve recados" on public.weekly_messages
  for all to authenticated using (public.is_therapist()) with check (public.is_therapist());

-- private_notes: só a terapeuta
drop policy if exists "terapeuta notas" on public.private_notes;
create policy "terapeuta notas" on public.private_notes
  for all to authenticated using (public.is_therapist()) with check (public.is_therapist());

-- badges
drop policy if exists "ler selos" on public.badges;
create policy "ler selos" on public.badges
  for select to authenticated using (patient_id = auth.uid() or public.is_therapist());
drop policy if exists "terapeuta selos" on public.badges;
create policy "terapeuta selos" on public.badges
  for all to authenticated using (public.is_therapist()) with check (public.is_therapist());

-- alerts: só a terapeuta
drop policy if exists "terapeuta alertas" on public.alerts;
create policy "terapeuta alertas" on public.alerts
  for all to authenticated using (public.is_therapist()) with check (public.is_therapist());

-- push_subscriptions: só a terapeuta, só as próprias
drop policy if exists "terapeuta inscricoes" on public.push_subscriptions;
create policy "terapeuta inscricoes" on public.push_subscriptions
  for all to authenticated
  using (user_id = auth.uid() and public.is_therapist())
  with check (user_id = auth.uid() and public.is_therapist());

-- ---------------------------------------------------------------------
-- CONTEÚDO INICIAL DAS SEMANAS (edite pelo painel)
-- ---------------------------------------------------------------------
insert into public.weeks (number, stage, title, task, practice) values
  (1, 'Iluminar', 'A realidade atual e a desejada',
      'Reconhecer a situação que você deseja transformar, o impacto dela na sua rotina e o que deseja viver no lugar dela.',
      'Escreva por 5 minutos: qual situação gera desconforto hoje? Como ela aparece no seu dia? O que você gostaria de viver no lugar dela?'),
  (2, 'Iluminar', 'Os padrões que se repetem',
      'Perceber os pensamentos, as emoções, as sensações do corpo e as respostas automáticas que aparecem diante do desconforto. Autorresponsabilidade não é culpa: é reconhecer onde existe possibilidade de ação.',
      'Escolha um desconforto do dia e anote: o que aconteceu de fato, como você interpretou, o que sentiu no corpo e qual foi a resposta automática (explodir, se calar, controlar, procrastinar, desistir ou buscar aprovação).'),
  (3, 'Ancorar', 'Corpo e regulação emocional',
      'Reconhecer os sinais do corpo diante do desconforto e desenvolver a capacidade de permanecer presente, mesmo quando a emoção é desconfortável.',
      'Respiração guiada: inspire em 4 tempos, segure em 2 e solte em 6. Repita por 5 minutos, percebendo onde o corpo começa a relaxar.'),
  (4, 'Ancorar', 'Mente e direcionamento da atenção',
      'Observar os pensamentos sem tratá-los automaticamente como verdades e direcionar a atenção para possibilidades, escolhas e soluções.',
      'Escrita curta: anote um pensamento que se repetiu hoje. Ao lado, responda: isso é um fato ou uma interpretação? Que outra possibilidade existe?'),
  (5, 'Ancorar', 'Do desconforto à ação consciente',
      'Diante de uma situação desafiadora: reconhecer o que sente, identificar o comportamento automático, regular-se e perguntar "Qual ação me aproxima do que desejo viver?".',
      'Ensaio mental: imagine uma situação que costuma gerar desconforto. Veja-se respirando, reconhecendo o que sente e escolhendo uma resposta diferente, realista e possível.'),
  (6, 'Ancorar', 'Na vida real',
      'Escolher uma pequena ação possível, ligada à transformação que você deseja, experimentá-la na rotina e aprender com o resultado.',
      'Defina uma pequena ação para hoje. À noite, escreva por 5 minutos: o que fiz, o que senti, o que foi difícil e o que aprendi.'),
  (7, 'Sustentar', 'Diálogo interno e evidências',
      'Desenvolver um diálogo interno que acolha sem retirar a autorresponsabilidade e reunir as provas das mudanças que você já construiu.',
      'Releia seus registros e escreva três situações que você viveu de um jeito diferente. Termine com uma frase de reconhecimento para si mesma.'),
  (8, 'Sustentar', 'O caminho de volta e a continuidade',
      'Reconhecer o retorno aos padrões antigos sem interpretá-lo como fracasso, saber quais recursos usar nesse momento e montar o seu Plano de Continuidade.',
      'Escreva as práticas que vão permanecer na sua rotina e o que você vai fazer quando perceber o padrão antigo voltando.')
on conflict (number) do nothing;
