# Agenda de Contatos
 
Aplicação web em que cada pessoa usuária entra com e-mail e senha e gerencia a **própria** agenda de contatos: listar, buscar, cadastrar, editar e excluir. Cada usuário enxerga apenas os seus contatos.
 
| Camada | Tecnologia |
|---|---|
| API | NestJS 12 + TypeScript |
| Banco | PostgreSQL 17 (Docker) + Prisma ORM 7 |
| Front | Next.js 16 (App Router) + React 19 + Tailwind CSS 4 |
| Testes | Jest + Supertest (e2e contra banco real) |
| Documentação da API | Swagger / OpenAPI (`@nestjs/swagger`) |
 
---
 
## Sumário
 
- [Pré-requisitos](#pré-requisitos)
- [Como rodar do zero](#como-rodar-do-zero)
- [Como rodar os testes](#como-rodar-os-testes)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Endpoints da API](#endpoints-da-api)
- [Decisões técnicas](#decisões-técnicas)
- [O que ficou de fora](#o-que-ficou-de-fora)
- [Segurança](#segurança)
- [Uso de IA](#uso-de-ia)
---
 
## Pré-requisitos
 
- **Node.js 24 ou superior** (desenvolvido com Node 26 LTS) e npm
- **Docker** com Docker Compose (no Windows: Docker Desktop com WSL 2 e virtualização habilitada na BIOS)
- **Git**
> **Windows/PowerShell:** se o `npm` falhar com "a execução de scripts foi desabilitada", rode uma vez:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`
 
---
 
## Como rodar do zero
 
Os comandos abaixo usam sintaxe de bash. No PowerShell, troque `cp` por `copy`.
 
### 1. Banco de dados
 
Na raiz do repositório:
 
```bash
docker compose up -d
```
 
Sobe um PostgreSQL na porta `5432` e cria dois bancos: `agenda` (desenvolvimento) e `agenda_test` (testes automatizados), este último pelo script `docker/init-test-db.sql`.
 
### 2. API (porta 3333)
 
```bash
cd apps/api
npm install
cp .env.example .env
```
 
Edite o `.env` e troque o `JWT_ACCESS_SECRET` por um valor aleatório. Para gerar um:
 
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
 
Crie as tabelas, gere o client do Prisma e popule o banco com os usuários de teste:
 
```bash
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
```
 
Suba a API:
 
```bash
npm run start:dev
```
 
### 3. Front (porta 3000)
 
Em outro terminal:
 
```bash
cd apps/web
npm install
cp .env.example .env.local
npm run dev
```
 
A documentação interativa da API fica em **http://localhost:3333/docs** (disponível apenas fora de produção).
Para testar as rotas protegidas por ela, execute primeiro `POST /auth/login` com um dos usuários de teste:
o navegador guarda os cookies de sessão e os envia automaticamente nas chamadas seguintes.


Acesse **http://localhost:3000**.
 
### Usuários de teste (criados pelo seed)
 
| E-mail | Senha | Contatos |
|---|---|---|
| `ana@teste.com` | `Senha@123` | Bruno Lima, Carla Souza |
| `beto@teste.com` | `Senha@123` | Diego Alves |
 
Dois usuários de propósito: entrando com cada um, dá para conferir que um não enxerga os contatos do outro. O seed pode ser executado várias vezes; ele recria os contatos desses usuários sem duplicar nada.
 
Não há cadastro de usuário pela tela (veja [O que ficou de fora](#o-que-ficou-de-fora)). Para criar outro usuário, acrescente-o ao `apps/api/prisma/seed.ts` e rode `npx prisma db seed` novamente.
 
### Variáveis de ambiente
 
| Arquivo | Variável | Para quê |
|---|---|---|
| `apps/api/.env` | `DATABASE_URL` | Conexão com o Postgres |
| | `PORT` | Porta da API (padrão 3333) |
| | `JWT_ACCESS_SECRET` | Segredo que assina o access token |
| | `JWT_ACCESS_TTL_MINUTES` | Validade do access token (padrão 30) |
| | `REFRESH_TOKEN_TTL_MINUTES` | Validade do refresh token (padrão 60) |
| `apps/web/.env.local` | `API_URL` | Para onde o Next repassa as chamadas `/api/*` |
 
O `apps/api/.env.test` está versionado de propósito: contém apenas valores de teste, sem segredo real, e permite rodar os testes logo após clonar.
 
---
 
## Como rodar os testes
 
Com o container do banco rodando:
 
```bash
cd apps/api
npm run test:e2e
```
 
O script:
 
1. aplica as migrations no banco `agenda_test` (`test/prepare-test-db.ts`);
2. roda o Jest carregando o `.env.test`, de modo que os testes **nunca** tocam o banco de desenvolvimento;
3. executa os arquivos em série (`--runInBand`), porque todos compartilham o mesmo banco e limpam os dados antes de cada teste.
**O que está coberto** (`apps/api/test/`):
 
| Área | Arquivo | Principais garantias |
|---|---|---|
| Login | `auth/login.e2e-spec.ts` | Cookies `httpOnly`/`SameSite`, resposta sem hash de senha, e-mail sem diferenciar maiúsculas, mensagem genérica para e-mail inexistente e senha errada, refresh guardado só como hash, validação da entrada |
| Rota protegida | `auth/me.e2e-spec.ts` | Recusa sem token, com assinatura forjada, com lixo no cookie e com token de usuário excluído |
| Refresh | `auth/refresh.e2e-spec.ts` | Emite novo par, rotaciona (token antigo deixa de valer), recusa token expirado ou desconhecido |
| Logout | `auth/logout.e2e-spec.ts` | Revoga no servidor, limpa os cookies, é idempotente, não derruba outras sessões |
| Contatos | `contacts/*.e2e-spec.ts` | Criar, buscar, listar, pesquisar, paginar, editar e excluir; normalização de telefone e e-mail; **isolamento entre usuários em todas as operações** (inclusive conferindo que nada foi alterado no banco) |
 
O front não tem testes automatizados (veja [Decisões técnicas](#13-testes-tdd-com-testes-e2e-contra-banco-real)).
 
---
 
## Estrutura do projeto
 
```
agenda-contatos/
├── docker-compose.yml          # PostgreSQL (dev + teste)
├── docker/init-test-db.sql     # cria o banco agenda_test
├── apps/
│   ├── api/                    # NestJS
│   │   ├── prisma/             # schema, migrations e seed
│   │   ├── src/
│   │   │   ├── features/       # uma pasta por funcionalidade (vertical slice)
│   │   │   │   ├── auth/       # login/, logout/, refresh/, me/, tokens/
│   │   │   │   └── contacts/   # create-contact/, get-contact/, list-contacts/,
│   │   │   │                   # update-contact/, delete-contact/
│   │   │   └── shared/         # o que mais de uma feature usa
│   │   │       ├── auth/       # guard, cookies, @CurrentUserId, JwtModule
│   │   │       └── prisma/     # PrismaService
│   │   └── test/               # testes e2e e utilitários
│   └── web/                    # Next.js
│       └── src/
│           ├── app/            # rotas: /login, /contacts, /contacts/new, /contacts/[id]
│           ├── components/     # cabeçalho, formulário de contato, alternância de tema
│           ├── lib/            # cliente HTTP, tipos, formatação
│           └── proxy.ts        # redireciona conforme a sessão
```
 
Cada funcionalidade segue o mesmo padrão: `*.dto.ts` (formato e validação da entrada), `*.command.ts` ou `*.query.ts` (a intenção) e `*.handler.ts` (a regra).
 
---
 
## Endpoints da API

A especificação completa, com os formatos de entrada e saída e as regras de validação de cada campo, está no Swagger: **http://localhost:3333/docs**. A tabela abaixo é um resumo.

Pelo front, as rotas ficam sob `/api/*` (ex.: `/api/auth/login`). O Next as repassa para a API.
 
| Método | Rota | Autenticação | Respostas |
|---|---|---|---|
| `POST` | `/auth/login` | não | `200` + cookies · `400` · `401` |
| `POST` | `/auth/refresh` | refresh token (cookie) | `204` + novos cookies · `401` |
| `POST` | `/auth/logout` | não exige | `204` |
| `GET` | `/auth/me` | access token | `200` · `401` |
| `GET` | `/contacts?search=&page=&pageSize=` | access token | `200` · `400` · `401` |
| `POST` | `/contacts` | access token | `201` · `400` · `401` |
| `GET` | `/contacts/:id` | access token | `200` · `400` · `401` · `404` |
| `PUT` | `/contacts/:id` | access token | `200` · `400` · `401` · `404` |
| `DELETE` | `/contacts/:id` | access token | `204` · `400` · `401` · `404` |
 
Formato de um contato:
 
```json
{
  "id": "uuid",
  "name": "Bruno Lima",
  "notes": "Colega de trabalho",
  "phones": [{ "number": "65999990001" }],
  "emails": [{ "address": "bruno@email.com" }]
}
```
 
---
 
## Decisões técnicas
 
Cada decisão segue o formato: **o que escolhi**, **alternativas**, **por quê** e **custo**.
 
### 1. API e front como dois projetos no mesmo repositório
 
- **Escolha:** NestJS para a API e Next.js para as telas, em `apps/api` e `apps/web`.
- **Alternativas:** um único projeto Next.js com Route Handlers e Prisma direto.
- **Por quê:** separa regra de negócio e segurança da interface. O Nest oferece injeção de dependência e módulos, o que deixa a organização por funcionalidade natural.
- **Custo:** mais configuração, dois processos para rodar e dois deploys.
### 2. PostgreSQL em Docker
 
- **Escolha:** PostgreSQL 17 via `docker compose`.
- **Alternativas:** SQL Server; SQLite.
- **Por quê:** imagem leve, roda em qualquer máquina (incluindo ARM), tem opções gratuitas gerenciadas para publicar e é o banco mais bem suportado pelo Prisma (ex.: busca sem diferenciar maiúsculas com `mode: 'insensitive'`). O SQLite simplificaria o ambiente, mas se comporta diferente do banco que se usaria em produção.
- **Custo:** exige Docker instalado (no Windows, WSL 2 e virtualização habilitada).
### 3. Prisma ORM, fixado na versão 7
 
- **Escolha:** Prisma 7.
- **Alternativas:** TypeORM; Drizzle; Prisma 8.
- **Por quê:** schema declarativo legível, migrations versionadas e client totalmente tipado. Durante o desenvolvimento, `npm install prisma` passou a instalar o **Prisma 8, ainda em release candidate**, que reescreve o fluxo de schema e migrations. Fixei a versão 7, estável e suportada.
- **Custo:** a migração para o 8 fica para quando ele estiver estável. No Prisma 7, `migrate dev` não gera mais o client automaticamente; é preciso rodar `prisma generate`.
### 4. Prisma usado diretamente, sem camada de repositório
 
- **Escolha:** os handlers usam o `PrismaService` (o próprio `PrismaClient` registrado na DI do Nest).
- **Alternativas:** interfaces de repositório (`IContactRepository`) com implementação em Prisma.
- **Por quê:** o Prisma já abstrai o acesso a dados. Um repositório por cima apenas repassaria chamadas, sem ganho real neste tamanho de domínio.
- **Custo:** os handlers ficam acoplados ao Prisma, e testes unitários exigiriam mockar o client. Por isso os testes são e2e contra um banco real (decisão 13).
### 5. Organização por funcionalidade (vertical slice) com comandos e consultas separados
 
- **Escolha:** uma pasta por caso de uso (`login/`, `create-contact/`, `list-contacts/`...), cada uma com DTO, comando ou consulta e handler.
- **Alternativas:** camadas horizontais (`controllers/`, `services/`, `repositories/`); o pacote `@nestjs/cqrs` com `CommandBus`/`QueryBus`.
- **Por quê:** cada caso de uso fica isolado e fácil de achar, alterar e testar. A separação entre escrita (comandos) e leitura (consultas) deixa claro o que altera estado. O barramento do `@nestjs/cqrs` foi dispensado: o controller chama o handler diretamente, o que tem a mesma separação com menos indireção. Regras usadas por mais de um caso de uso ficam em arquivos próprios (`contact-rules.ts`, `contact.select.ts`).
- **Custo:** mais arquivos do que um service único por recurso, e alguma cerimônia para um domínio pequeno.
### 6. Autenticação: access token JWT curto + refresh token rotativo guardado no banco
 
- **Escolha:** access token JWT de **30 min** (validado só pela assinatura) e refresh token **aleatório** de **60 min**, guardado no banco como hash SHA-256 e **trocado a cada uso**.
- **Alternativas:** sessão simples no banco (consulta a cada requisição); só JWT, sem refresh (logout não revoga nada); refresh token também em JWT.
- **Por quê:** a maior parte das requisições não consulta o banco para autenticar, e o logout continua revogando a sessão de verdade, porque o refresh vive no banco. A rotação mantém logado quem está usando a aplicação e encerra a sessão após 1h sem uso. O refresh é aleatório, e não JWT, porque ele já é conferido no banco: um JWT não acrescentaria nada.
- **Custo:** mais peças (rota de refresh, rotação, renovação automática no front). Após o logout, um access token já emitido continua válido até expirar (no máximo 30 min), já que JWT não é revogável sem consultar o banco.
### 7. Tokens em cookies `httpOnly` e front na mesma origem da API
 
- **Escolha:** os dois tokens trafegam só em cookies `httpOnly` + `SameSite=Lax` (+ `Secure` em produção). O Next repassa `/api/*` para a API (`rewrites`), então navegador, front e API ficam na mesma origem.
- **Alternativas:** token no `localStorage` com header `Authorization`; front e API em origens diferentes com CORS.
- **Por quê:** o JavaScript da página não consegue ler um cookie `httpOnly`, o que protege os tokens contra XSS (no `localStorage`, qualquer script injetado os leria). Com a mesma origem, os cookies funcionam sem configuração de CORS ou de cookies de terceiros.
- **Custo:** o front depende do proxy do Next. Em produção, front e API precisam ficar no mesmo domínio ou atrás do mesmo proxy.
### 8. Hash de senha com argon2id
 
- **Escolha:** `argon2` (variante argon2id).
- **Alternativas:** bcrypt.
- **Por quê:** é o algoritmo recomendado atualmente para senhas (vencedor da Password Hashing Competition, recomendado pela OWASP), resistente a ataques com GPU por exigir memória. O salt é gerado e embutido no hash automaticamente.
- **Custo:** módulo nativo, que exige aprovar o script de instalação no npm.
### 9. Usuários criados por seed
 
- **Escolha:** `prisma db seed` cria dois usuários com contatos.
- **Alternativas:** tela de cadastro; script de linha de comando.
- **Por quê:** o enunciado pede login, e não cadastro. O seed resolve o "como os usuários passam a existir" sem uma funcionalidade a mais para validar e proteger, e já entrega dois usuários para conferir o isolamento.
- **Custo:** um usuário novo exige editar o seed.
### 10. Modelo de dados
 
- **Escolha:** tabelas `users`, `refresh_tokens`, `contacts`, `contact_phones` e `contact_emails`. IDs em UUID. Exclusão em cascata. Telefone guardado só com dígitos; e-mails (de usuário e de contato) normalizados para minúsculas.
- **Alternativas:** um telefone e um e-mail por contato (colunas na própria tabela); tabela única `contact_methods` com uma coluna de tipo; IDs autoincrementais; exclusão lógica.
- **Por quê:** tabelas filhas permitem vários telefones e e-mails, cada uma com validação própria (uma tabela genérica misturaria formatos). UUID não permite adivinhar IDs vizinhos nem revela a quantidade de registros. Guardar só dígitos facilita a busca e deixa a formatação para a tela.
- **Custo:** consultas com relações e edição em transação. A exclusão é definitiva (sem lixeira).
### 11. Contrato da API
 
- **Escolha:** telefones e e-mails como objetos (`{ "number": "..." }`); listagem paginada no formato `{ items, total, page, pageSize }`; edição com `PUT` (substitui o contato inteiro); `404` para contato de outro usuário.
- **Alternativas:** listas de texto (`["659..."]`); array puro na listagem; `PATCH`; `403` para recurso alheio.
- **Por quê:** objetos e o envelope de paginação permitem evoluir sem quebrar clientes (ex.: acrescentar o tipo do telefone). `PUT` reaproveita a validação da criação e evita a complexidade de atualizar listas parcialmente, e o formulário sempre envia o contato completo. `404` não revela se aquele ID existe.
- **Custo:** `PUT` exige enviar o contato inteiro mesmo para alterar um campo.
### 12. Busca por nome, e-mail e telefone
 
- **Escolha:** um único campo de busca procura, por trecho e sem diferenciar maiúsculas, em nome, e-mails e telefones. Na busca por telefone, a formatação é ignorada (`(65) 3333` encontra `6533330002`).
- **Alternativas:** filtros separados por campo; busca full-text.
- **Por quê:** é o comportamento esperado de uma agenda: digitar qualquer coisa que se lembra do contato. O filtro por usuário fica fora do `OR`, garantindo que a busca só percorra os contatos de quem pergunta.
- **Custo:** `contains` vira `ILIKE '%termo%'`, que não usa índice. É irrelevante para uma agenda pessoal; com grande volume, usaria `pg_trgm` ou full-text.
### 13. Testes: TDD com testes e2e contra banco real
 
- **Escolha:** cada funcionalidade da API foi desenvolvida escrevendo primeiro os testes (commit `test(...)` com os testes falhando) e depois a implementação (commit `feat(...)`). Os testes são e2e (HTTP real via Supertest) contra um banco PostgreSQL de teste isolado.
- **Alternativas:** testes unitários com mocks do Prisma; testes escritos depois do código; banco em memória.
- **Por quê:** os riscos principais (autenticação, isolamento entre usuários, validação) estão na integração entre HTTP, regras e banco, e um teste e2e verifica o comportamento real. Como os testes não dependem da organização interna, permitem refatorar com segurança. O ciclo vermelho → verde aparece no histórico de commits.
- **Custo:** mais lentos que testes unitários e dependem do Docker. O front ficou sem testes automatizados: a prioridade foi cobrir a API, onde estão as regras e a segurança.
### 14. Front: componentes cliente com `fetch` e renovação automática da sessão
 
- **Escolha:** páginas como componentes cliente usando `fetch` por um cliente próprio (`src/lib/api.ts`). Ao receber `401`, o cliente chama `/auth/refresh` **uma única vez**, mesmo que várias requisições falhem juntas, e repete a requisição. O `proxy.ts` redireciona para `/login` quem não tem cookie de sessão.
- **Alternativas:** React Query ou SWR; Server Components buscando dados no servidor; Server Actions.
- **Por quê:** poucas telas e nenhuma necessidade de cache complexo; uma dependência a menos. O refresh único é necessário por causa da rotação: duas renovações simultâneas com o mesmo token fariam a segunda falhar e deslogar o usuário. O `proxy.ts` é só conveniência de navegação; a segurança é garantida pela API em toda requisição.
- **Custo:** os dados aparecem depois do carregamento da página (estado "Carregando...").
### 15. Tema com tokens de cor e alternância claro/escuro
 
- **Escolha:** cores por função (`surface`, `muted`, `line`, `accent`, `danger`) definidas como variáveis CSS no Tailwind 4, com valores para tema claro e escuro, mais paleta verde oliva (`primary`). O tema segue o do sistema até o usuário escolher no botão; a escolha fica no `localStorage`.
- **Alternativas:** cores fixas do Tailwind com `dark:` em cada classe; só o tema do sistema.
- **Por quê:** as telas não precisam saber qual tema está ativo, e trocar a paleta é editar um único arquivo. Um script no `<head>` aplica o tema antes da renderização, evitando o "piscar".
- **Custo:** um script inline no layout e cuidado com hidratação (`suppressHydrationWarning` no `<html>`).
### 16. Cache Components do Next 16 mantido
 
- **Escolha:** mantive o `cacheComponents` que o `create-next-app` ativou. Partes que dependem da URL (como `useParams` na edição) ficam dentro de `<Suspense>`.
- **Alternativas:** desativar o recurso.
- **Por quê:** o restante da página (cabeçalho, títulos) é pré-renderizado e aparece imediatamente.
- **Custo:** como os dados vêm da API pelo navegador, o ganho é pequeno, e o recurso exige organizar as páginas em torno do `Suspense`. Desativá-lo seria uma simplificação razoável.
### 17. Documentação da API com Swagger

- **Escolha:** `@nestjs/swagger` com o plugin do Nest CLI, servido em `/docs` apenas fora de produção.
- **Alternativas:** documentar os endpoints só no README; coleção do Postman/Insomnia versionada no repositório.
- **Por quê:** o plugin gera a documentação a partir dos próprios DTOs e validações (`@IsEmail`, `@MaxLength`...), então ela não fica desatualizada em relação ao código. A página permite testar a API direto no navegador, inclusive as rotas protegidas: o login feito por ela grava os cookies na mesma origem da API.
- **Custo:** os handlers devolvem objetos do Prisma, então os formatos de resposta precisam de classes só para documentação (`contact-response.dto.ts`), que podem divergir do `contactSelect` se um for alterado sem o outro. Exige reiniciar a API para refletir mudanças nos DTOs, porque o plugin atua na compilação.
---
 
## O que ficou de fora
 
**Funcionalidades**
 
- **Cadastro de usuário, troca e recuperação de senha:** fora do escopo pedido. Exigiriam política de senha, confirmação de e-mail e proteção contra abuso.
- **Tipo do telefone e do e-mail** (celular, trabalho...): planejado como uma migration com enums (`PhoneType`, `EmailType`) e coluna `type` com valor padrão. O formato de objetos da API já permite acrescentar o campo sem quebrar o front.
- **Favoritos, foto, importação/exportação e lixeira (exclusão lógica):** não pedidos, e acrescentariam telas e regras sem mudar o essencial.
- **Testes no front:** com mais tempo, um teste ponta a ponta com Playwright cobrindo login → criar → editar → buscar → excluir → sair.
**O que faria diferente em produção**
 
- **Deploy e CI:** Dockerfile para API e front, pipeline rodando lint e testes a cada push, migrations aplicadas com `prisma migrate deploy` no deploy.
- **Segredos:** `JWT_ACCESS_SECRET` e credenciais do banco em um gerenciador de segredos, nunca em arquivo.
- **HTTPS obrigatório:** os cookies já recebem `Secure` quando `NODE_ENV=production`.
- **Observabilidade:** logs estruturados, rastreio de erros e auditoria de logins.
- **Mensagens de validação:** algumas mensagens padrão do class-validator ainda estão em inglês; traduziria todas.
- **Busca:** índice `pg_trgm` ou full-text, caso o volume de contatos crescesse.
---
 
## Segurança
 
### O que foi feito
 
**Senhas**
- Hash com argon2id; a senha em texto nunca é gravada nem registrada em log.
- O hash nunca sai da API: as consultas selecionam explicitamente os campos públicos.
- Login com a **mesma mensagem** para e-mail inexistente e senha errada, para não revelar quais e-mails estão cadastrados.
**Sessão**
- Tokens apenas em cookies `httpOnly` (inacessíveis ao JavaScript, protegendo contra XSS), `SameSite=Lax` (não enviados em requisições originadas em outros sites, mitigando CSRF) e `Secure` em produção.
- Tokens nunca vão no corpo das respostas.
- Refresh token guardado **só como hash SHA-256**: um vazamento do banco não entrega sessões válidas.
- **Rotação com uso único garantido pelo banco:** o token só é trocado se a exclusão do registro antigo realmente aconteceu, o que impede usar o mesmo token em duas requisições simultâneas.
- **Logout revoga no servidor** (apaga o refresh), além de limpar os cookies. Não exige access token válido, para funcionar mesmo após a expiração.
- JWT com algoritmo fixado (`HS256`) na verificação, evitando ataques de troca de algoritmo (como `alg: none`).
- Token de um usuário excluído é recusado, mesmo com assinatura válida.
**Dados dos contatos**
- **Isolamento por usuário em toda operação:** o `userId` vem sempre do token, nunca do corpo ou da URL, e todas as consultas filtram por `id` + `userId`. Contato de outro usuário responde `404`, sem confirmar que existe. Há testes de isolamento para leitura, busca, edição e exclusão, conferindo também que nada foi alterado no banco.
- Validação de toda entrada (`ValidationPipe` com `whitelist` e `forbidNonWhitelisted`): campos não previstos, como `userId`, são recusados com `400`. IDs são validados como UUID.
- Limites de tamanho em todos os campos e na quantidade de telefones e e-mails, para impedir requisições abusivas.
- Edição em transação: o contato nunca fica pela metade se algo falhar.
- Swagger desativado quando `NODE_ENV=production`, para não expor o mapa da API em produção.
### O que ainda falta
 
- **Limite de tentativas de login** (ex.: `@nestjs/throttler`): hoje é possível tentar senhas em sequência sem bloqueio.
- **Cabeçalhos de segurança** com `helmet` na API e Content Security Policy no front.
- **Diferença de tempo no login:** com e-mail inexistente, a resposta sai um pouco mais rápido porque o argon2 não roda, o que em tese permite descobrir e-mails cadastrados medindo o tempo. A correção é verificar a senha contra um hash falso nesse caso.
- **Access token após o logout:** continua válido até expirar (no máximo 30 min) se tiver sido copiado antes. Reduzir a validade ou manter uma lista de revogação resolveria, com custo de desempenho.
- **Detecção de reuso de refresh token:** hoje um token reutilizado é apenas recusado. O ideal seria revogar todas as sessões daquele usuário, já que o reuso indica roubo.
- **Limpeza de refresh tokens expirados:** são removidos quando alguém tenta usá-los, mas os nunca usados permanecem na tabela. Uma rotina periódica resolveria.
- **Rotação do segredo do JWT** e suporte a mais de uma chave ativa.
- **Dependências:** o `npm audit` aponta vulnerabilidades em dependências de desenvolvimento, que precisariam de revisão antes de produção.
- **Cabeçalhos de segurança** com `helmet` na API e Content Security Policy no front. Ao adicionar o `helmet`, será preciso liberar os scripts da página `/docs` do Swagger na política de CSP.
---
 
## Uso de IA
 
> ✏️ *Rascunho: revise e reescreva com as suas palavras, ajustando ao que de fato aconteceu.*
 
Usei o **Claude (Anthropic)** como par de programação durante todo o projeto, numa conversa contínua:
 
- **Arquitetura e decisões:** discuti alternativas e trade-offs (Next + Nest vs. só Next, Postgres vs. SQL Server, repositório sobre o Prisma, sessão no banco vs. JWT, PUT vs. PATCH) antes de decidir. Auxilio para elaboração das estruturas de dados necessário para aplicação, bem como, tomada de decisões de quais dados deveriam ser usados para refletir um exemplo real de aplicação, sem perder a essência de uma amostra de programação. Algumas decisões partiram de mim e mudaram ao longo da conversa: optei por JWT com refresh rotativo, arquitetura ordenada por features no padrão vertical slice, por vários telefones e e-mails por contato, por deixar o tipo do telefone para uma migration posterior e pelo tema verde oliva com alternância claro/escuro.
- **Ambiente:** ajuda para resolver problemas de configuração no Windows (política de execução do PowerShell, fnm, WSL e virtualização na BIOS para o Docker) e para identificar que o npm passou a instalar o Prisma 8 (release candidate), o que me levou a fixar o Prisma 7.
- **Código e testes:** o assistente propôs o código passo a passo, sempre com os testes antes da implementação. Eu criei cada arquivo, propus melhorias que considerei necessárias e obrigatórias para atender os requisitos do projeto, além de alterações de código feitas inteiramente por mim, rodei os testes, investiguei os erros que apareceram (configuração do Jest com ESM, módulos do Nest, rotas do Next) e fiz cada commit.
- **Documentação:** este README partiu de um rascunho gerado a partir das decisões tomadas na conversa e foi revisado por mim.