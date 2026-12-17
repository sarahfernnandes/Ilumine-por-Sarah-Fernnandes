-- =====================================================================
-- ILUMINE · atualização para o novo método (Iluminar, Ancorar, Sustentar)
--
-- Como usar, no SQL Editor do Supabase:
--   1) Rode primeiro o arquivo supabase/schema.sql (ele acrescenta as
--      colunas novas sem apagar nada).
--   2) Depois rode este arquivo.
--
-- Este arquivo SUBSTITUI o texto das 8 semanas pelo do novo método.
-- Pode rodar mais de uma vez.
-- =====================================================================

-- Textos das 8 semanas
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
on conflict (number) do update
  set stage = excluded.stage, title = excluded.title, task = excluded.task, practice = excluded.practice;

-- Registros antigos: "marido" passa a se chamar "relacionamento"
update public.fights set with_whom = 'relacionamento' where with_whom = 'marido';

-- Selos da versão anterior que deixaram de existir
delete from public.badges where code in ('deixei_passar', 'roteiro_5');

-- Recalcula os selos de todas as pacientes com as regras novas
select public.atualizar_selos(id) from public.patients;
