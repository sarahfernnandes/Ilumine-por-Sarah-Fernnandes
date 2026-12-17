# Ilumine

App do método Ilumine, da Sarah Fernandes: do desconforto emocional à transformação da vida. São 8 semanas em 3 pilares (Iluminar, Ancorar, Sustentar) e depois a Continuidade.

- **Pacientes** usam o app pelo celular (endereço `/app`): check-in diário, registro de desconforto, jornada das 8 semanas, evolução com o Registro de Evidências e selos.
- **A Sarah** usa o painel (endereço `/painel`): acompanha as pacientes, escreve recados e notas e recebe avisos no celular.

---

## Como colocar no ar (passo a passo)

São 6 partes. Faça uma de cada vez, na ordem. Nenhuma exige programar.

Você vai criar contas gratuitas em três serviços:

| Serviço | Para quê |
|---|---|
| **GitHub** | Guarda o código do app |
| **Supabase** | Guarda os dados e faz o login por código no e-mail |
| **Netlify** | Coloca o app no ar, num endereço na internet |
| **Gmail** | Envia os e-mails com o código de entrada |

> **Chaves secretas:** em alguns passos você vai copiar "chaves". As marcadas como **SECRETA** nunca devem ser enviadas por mensagem, postadas ou coladas em outro lugar além do indicado aqui.

---

### Parte 1 · Supabase (banco de dados)

1. Entre em **supabase.com** e crie uma conta (pode usar a conta do GitHub).
2. Clique em **New project**.
   - **Name:** `ilumine`
   - **Database Password:** clique em **Generate a password** e guarde num lugar seguro.
   - **Region:** **South America (São Paulo)**.
   - Clique em **Create new project** e espere uns 2 minutos.
3. No menu da esquerda, abra **SQL Editor**.
4. Abra o arquivo `supabase/schema.sql` deste projeto, copie **todo** o conteúdo, cole no editor e clique em **Run**.
   Deve aparecer "Success". Se precisar, pode rodar de novo depois: nada se perde.
5. Vá em **Configurações do projeto › Chaves de API › Chaves de API legadas** e anote três coisas:
   - **Project URL** (algo como `https://abcd1234.supabase.co`)
   - **anon public** (uma chave longa)
   - **service_role**: **SECRETA**

### Parte 2 · Login por código no e-mail

1. No Supabase, abra **Autenticação › Entrar / Fornecedores** (Sign In / Providers):
   - Desligue a opção de **permitir que novos usuários se inscrevam**. Assim só entra quem você cadastrar.
   - Clique em **E-mail**, confira que está ligado e deixe o **tamanho do OTP** em **6**.
   - Salve.
2. Abra **Autenticação › E-mails › Link mágico ou OTP** e troque o conteúdo por (só fica editável depois do passo 3):
   - **Subject:** `Seu código do Ilumine`
   - **Body:**
     ```html
     <h2>Seu código do Ilumine</h2>
     <p>Use este código para entrar:</p>
     <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
     <p>Ele vale por alguns minutos. Se não foi você que pediu, ignore este e-mail.</p>
     ```
   - Clique em **Save**.
3. **Envio dos e-mails (obrigatório):** o envio padrão do Supabase só manda e-mail para a equipe do projeto (no máximo 2 por hora) e não deixa editar o modelo do passo 2. Por isso, ligue o Supabase a uma conta do Gmail:
   1. Na conta do Gmail que vai enviar os códigos, ative a **Verificação em duas etapas** (myaccount.google.com/security).
   2. Abra **myaccount.google.com/apppasswords**, crie uma senha de app chamada `Ilumine` e copie a senha de 16 letras (**SECRETA**).
   3. No Supabase, abra **Autenticação › E-mails › Configurar SMTP**, ligue o **SMTP personalizado** e preencha:
      - **E-mail do remetente** e **Nome de usuário:** o endereço do Gmail
      - **Nome do remetente:** `Ilumine`
      - **Host:** `smtp.gmail.com` · **Porta:** `465`
      - **Senha:** a senha de app do Google
   4. Salve. O aviso de que o Gmail é um "provedor pessoal" pode ser ignorado: o limite de cerca de 500 e-mails por dia é mais que suficiente.
   5. Faça agora o passo 2 (modelo do e-mail), que passa a ficar editável. No corpo, clique em **Fonte** para editar.

   > Com um domínio próprio, dá para trocar o Gmail por um serviço como o Resend (smtp.resend.com, porta 465), sem mexer no app.

### Parte 3 · Sua conta de terapeuta

1. No Supabase, abra **Autenticação › Usuários › Adicionar usuário › Criar novo usuário**.
2. Coloque **o seu e-mail**, deixe marcado **Confirmar usuário automaticamente**, use qualquer senha (ela não é usada) e clique em **Criar usuário**.
3. Abra o **SQL Editor**, cole a linha abaixo trocando pelo seu e-mail e clique em **Run**:
   ```sql
   update app_settings set therapist_email = 'seu-email@exemplo.com' where id = 1;
   ```

> Alternativa para quem usa o computador com o projeto: preencha o arquivo `.env` e rode `npm run setup:terapeuta`, que faz os passos 1 a 3 sozinho.

### Parte 4 · Chaves das notificações

As notificações no celular precisam de um par de chaves (pública e privada). Quem estiver ajudando com o código gera com `npm run gerar:chaves`. Guarde:
- **Public Key**: vai em `VITE_VAPID_PUBLIC_KEY`
- **Private Key**: vai em `VAPID_PRIVATE_KEY` (**SECRETA**)

### Parte 5 · Netlify (colocar no ar)

1. Entre em **netlify.com** e crie uma conta usando o GitHub.
2. Clique em **Add new site › Import an existing project › GitHub** e escolha o repositório `ilumine`.
3. As configurações de build já vêm do projeto. Não mude nada.
4. Antes de publicar, abra **Environment variables** (ou, depois, **Site configuration › Environment variables**) e adicione uma por uma:

   | Nome | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL do Supabase |
   | `VITE_SUPABASE_ANON_KEY` | chave anon public |
   | `SUPABASE_SERVICE_ROLE_KEY` | chave service_role (**SECRETA**) |
   | `VITE_VAPID_PUBLIC_KEY` | Public Key das notificações |
   | `VAPID_PRIVATE_KEY` | Private Key das notificações (**SECRETA**) |
   | `VAPID_SUBJECT` | `mailto:` + seu e-mail, ex.: `mailto:sarah@exemplo.com` |
   | `THERAPIST_EMAIL` | seu e-mail |

5. Clique em **Deploy**. Em 1 ou 2 minutos aparece o endereço do site (ex.: `ilumine-sarah.netlify.app`). Em **Domain management** você pode trocar o nome ou usar um domínio próprio.
6. Clique em **Make public**, para que as pacientes consigam abrir o site sem conta na Netlify. O login por código continua protegendo os dados.
7. Volte ao Supabase, abra **Autenticação › Configuração de URL** e coloque o endereço do site em **URL do site**. Salve.

> Sempre que mudar uma variável na Netlify, abra **Deploys › Trigger deploy › Deploy site** para ela valer.

### Parte 6 · Primeiro uso

1. No celular, abra o endereço do site e entre com o seu e-mail. Chega um código de 6 números; digite e pronto. Você cai no **painel**.
2. **Instale na tela de início:**
   - iPhone (Safari): botão **Compartilhar › Adicionar à Tela de Início**.
   - Android (Chrome): menu **⋮ › Instalar app**.
3. Abra o Ilumine **pelo ícone** e toque em **Ativar notificações neste aparelho**. No iPhone, isso só funciona aberto pelo ícone.
4. Em **Cadastrar paciente**, coloque nome, e-mail e data de início.
5. Envie o endereço do site para a paciente. Ela entra com o e-mail dela, aceita o termo e começa.

---

## Como funciona

### Para a paciente
- **Início:** nível com barra de pontos de luz, sequência de dias, "Minha transformação" (o texto que você escreve na ficha dela), check-in de hoje (3 toques), cartão da semana, recado da Sarah e "Registrar um desconforto".
- **Registro de desconforto:** "Qual ação me aproxima do que desejo viver?". Onde aconteceu, o que aconteceu, o que sentiu, onde sentiu no corpo, intensidade (1 a 5), pensamento, resposta automática, se experimentou uma resposta diferente e o que fez (ou o que faria).
- **Jornada:** as 8 semanas nos 3 pilares e, ao final, a Continuidade (30 dias de suporte).
- **Evolução:** Registro de Evidências (por semana: respostas diferentes e respostas no automático, comparadas com o ponto de partida), a lista "Minhas evidências" e os selos.
- **Preciso de ajuda:** sempre no topo. Avisa a Sarah e mostra CVV 188, SAMU 192 e Polícia 190.

**Pontos de luz:** check-in 10, prática feita +10, desconforto registrado 5, resposta diferente (evidência) +20.
**Níveis:** Faísca (0), Vela (200), Lamparina (600), Farol (1200).

### Para a Sarah
- **Cores na lista:**
  - 🔴 alerta de ajuda ou desconforto de intensidade 5 não lido, 2 dias ou mais sem check-in, ou semana atual com mais respostas no automático do que o ponto de partida
  - 🟡 1 dia sem check-in ou energia 1 ou 2 no último check-in
  - 🟢 os demais casos
- **Avisos no celular:** pedido de ajuda e desconforto de intensidade 5 chegam na hora. Todo dia às 9h (Brasília) o sistema verifica quem está há 2 dias sem check-in e quem teve 3 dias de energia baixa. Às segundas, verifica quem fechou a semana com mais respostas no automático do que o ponto de partida e manda o resumo da semana (check-ins, evidências e respostas no automático). Na Continuidade essa comparação não é feita. Em **Configurações** você escolhe quais avisos chegam no celular. Todos aparecem no sininho do painel.
- A verificação diária também mantém o Supabase ativo. No plano gratuito ele pausa depois de alguns dias sem uso.

---

## Como atualizar o banco quando o app mudar

Quando uma atualização do app pedir mudança no banco, faça no Supabase, em **SQL Editor**:
1. Cole e rode (**Run**) o `supabase/schema.sql` inteiro. Ele não apaga nada do que já existe.
2. Se a atualização vier com um arquivo próprio (como `supabase/atualizacao-metodo.sql`), cole e rode esse arquivo depois.

O `atualizacao-metodo.sql` troca o texto das 8 semanas pelo do método novo. Se você tinha editado alguma semana em **Configurações**, ela volta para o texto novo e pode ser editada de novo.

Na ficha de cada paciente, preencha **Transformação desejada** e o **Ponto de partida** (quantas respostas no automático ela tem por semana).

---

## Para quem for mexer no código

```bash
npm install
cp .env.example .env   # preencha os valores
npm run dev            # abre em http://localhost:5173
```

- As funções do servidor (`netlify/functions`) rodam só com a Netlify. Para testá-las no computador, use `npx netlify dev`.
- `npm run build` gera a versão final em `dist/`.
- `npm run gerar:chaves` gera as chaves das notificações.
- `npm run gerar:icones` recria os ícones a partir de `public/favicon.svg`.
- `npm run setup:terapeuta` cria a conta da terapeuta usando o `.env`.

**Tecnologias:** Vite, React, TypeScript, Tailwind CSS, vite-plugin-pwa, Supabase, Netlify Functions, web-push e Recharts.

**Estrutura:**
```
supabase/schema.sql          banco de dados completo (tabelas, regras de acesso, semanas)
supabase/atualizacao-metodo.sql  atualização para o método novo (semanas e selos)
src/pages/app/               telas da paciente
src/pages/painel/            painel da terapeuta
src/lib/progresso.ts         regras do método: semanas, pontos, níveis, selos, status
src/sw.ts                    service worker (notificações)
netlify/functions/           cadastrar-paciente, excluir-paciente, alerta, verificacao-diaria
```

**Segurança:** a chave `service_role` e a chave privada das notificações ficam só nas variáveis da Netlify e no `.env` do computador, que nunca vai para o GitHub. As regras de acesso do banco garantem que cada paciente veja só os próprios dados e nunca veja notas privadas nem alertas.
