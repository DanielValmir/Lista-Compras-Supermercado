# Especificação Técnica — App "Lista de Compras Compartilhada"

## 1. Contexto e Objetivo

App web para casal (2 usuários) criar e gerenciar listas de compras de supermercado em conjunto, com edição simultânea em tempo real — ambos podem estar no mercado ao mesmo tempo, em corredores diferentes, adicionando/marcando itens no celular, e ver as mudanças um do outro quase instantaneamente.

**Objetivo do desenvolvedor**: projeto de aprendizado de stack web moderna (React + Supabase). Desenvolvedor vem de background Delphi/Firebird/SQL, sem experiência prévia declarada em desenvolvimento web.

**Não é objetivo desta V1**: multi-lista, histórico de compras, sugestão automática de itens, comparação de preços, publicação em loja de apps.

---

## 2. Stack Técnica

| Camada | Tecnologia | Justificativa |
|---|---|---|
| Frontend | React (Vite) | Estado reativo necessário para UI que atualiza sozinha quando o outro usuário marca um item |
| Backend / Banco | Supabase (Postgres) | Postgres relacional puro — transição mental mais fácil vindo de SQL/Firebird do que um NoSQL |
| Autenticação | Supabase Auth (email/senha) | Nativo, resolve login sem código customizado |
| Realtime | Supabase Realtime (Postgres changes) | Sincronização instantânea entre os dois celulares |
| Hosting | Vercel | Deploy grátis, integração direta com repositório React |
| Formato do app | PWA (Progressive Web App) | Instalável na tela inicial do celular sem passar por loja de apps; funciona offline-first parcialmente |

---

## 3. Modelo de Dados (Postgres / Supabase)

```sql
-- Grupos representam o "casal" ou unidade familiar que compartilha a lista
create table grupos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  criado_em timestamptz not null default now()
);

-- Relação N:N entre usuários (auth.users do Supabase) e grupos
create table usuarios_grupos (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  grupo_id uuid not null references grupos(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, grupo_id)
);

-- Categorias pertencem sempre a um grupo específico (nunca globais)
create table categorias (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id) on delete cascade,
  nome text not null,
  ordem integer not null,
  is_padrao boolean not null default false,
  criado_em timestamptz not null default now()
);

-- Itens da lista de compras
create table itens (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id) on delete cascade,
  categoria_id uuid not null references categorias(id) on delete cascade,
  nome text not null,
  nome_normalizado text not null, -- lowercase + trim, para checagem de duplicata
  comprado boolean not null default false,
  deletado boolean not null default false, -- soft delete
  criado_por uuid not null references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index idx_itens_grupo on itens(grupo_id) where deletado = false;
create index idx_itens_normalizado on itens(grupo_id, categoria_id, nome_normalizado) where deletado = false;
```

### 3.1 Regra de negócio: criação de grupo e seed de categorias

Quando um grupo é criado, inserir automaticamente estas categorias padrão (com `is_padrao = true`, `ordem` sequencial 1 a 7):

1. Hortifruti
2. Açougue
3. Laticínios
4. Mercearia
5. Limpeza
6. Higiene
7. Bebidas

Categorias criadas pelo usuário depois: `is_padrao = false`, `ordem = coalesce(max(ordem), 0) + 1` (sempre no fim da lista, sem reordenação manual nesta versão).

### 3.2 Regra de negócio: normalização e duplicata

Antes de inserir um item, normalizar `nome` para `nome_normalizado` (lowercase, trim, remover espaços duplicados). Checar se já existe item com mesmo `nome_normalizado` na mesma `categoria_id` e `grupo_id` com `deletado = false`. Se existir:
- Não criar linha duplicada
- Se o item existente estava marcado como `comprado = true` e `deletado = false`, apenas resetar `comprado = false` (reaproveita a linha)

### 3.3 Regra de negócio: exclusão

Nunca fazer `delete` físico de item na V1. Sempre `update itens set deletado = true`. Motivo: reduz risco de conflito de edição simultânea (ex: usuário A marca "comprado" no exato momento em que usuário B deleta o mesmo item — com soft delete, o pior caso é um item marcado como deletado e comprado ao mesmo tempo, que é inofensivo e reconciliável, contra perda de dado real com hard delete).

### 3.4 Fora de escopo da V1 (não implementar)

- Edição de nome de item já criado
- Reordenação manual de categorias (drag-and-drop)
- Edição/exclusão de categoria
- Múltiplas listas por grupo
- Histórico de compras / analytics
- Preços e comparação entre mercados

---

## 4. Segurança — Row Level Security (RLS)

RLS deve ser habilitado em `grupos`, `categorias`, `itens`, `usuarios_grupos`. Sem RLS, qualquer usuário autenticado pode ler/escrever dados de outro grupo diretamente pela API do Supabase, contornando a UI.

```sql
alter table grupos enable row level security;
alter table categorias enable row level security;
alter table itens enable row level security;
alter table usuarios_grupos enable row level security;

-- Usuário só vê grupos dos quais participa
create policy "select_proprio_grupo" on grupos for select
  using (id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

-- Categorias: select/insert/update restritos ao grupo do usuário
create policy "select_categorias_do_grupo" on categorias for select
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "insert_categorias_do_grupo" on categorias for insert
  with check (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

-- Itens: select/insert/update restritos ao grupo do usuário
create policy "select_itens_do_grupo" on itens for select
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "insert_itens_do_grupo" on itens for insert
  with check (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "update_itens_do_grupo" on itens for update
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

-- usuarios_grupos: usuário só vê suas próprias associações
create policy "select_proprias_associacoes" on usuarios_grupos for select
  using (usuario_id = auth.uid());
```

Nota: não criar policy de `delete` físico em `itens` — a aplicação nunca deve fazer delete físico (ver 3.3), então a policy de update já cobre o soft delete.

---

## 5. Realtime

Subscrever à tabela `itens` filtrado por `grupo_id`, escutando eventos `INSERT` e `UPDATE`:

```javascript
supabase
  .channel(`itens-grupo-${grupoId}`)
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'itens', filter: `grupo_id=eq.${grupoId}` },
    (payload) => {
      // atualizar estado local da lista conforme payload.eventType (INSERT/UPDATE)
    }
  )
  .subscribe();
```

Necessário habilitar Realtime na tabela `itens` no painel do Supabase (Database > Replication).

---

## 6. Fluxo de Autenticação e Criação de Grupo

1. Usuário se cadastra via Supabase Auth (email/senha)
2. No primeiro acesso, o app pergunta: "Criar um novo grupo" ou "Entrar em grupo existente" (via código de convite)
3. **Criar grupo**: insere linha em `grupos`, insere linha em `usuarios_grupos` vinculando o usuário criador, dispara o seed de categorias padrão (seção 3.1)
4. **Entrar em grupo existente**: precisa de um código de convite. Solução simples para V1: usar o próprio `id` (uuid) do grupo como "código", copiável/compartilhável pelo criador. Segundo usuário insere esse uuid em um campo "Entrar em grupo" que cria a linha correspondente em `usuarios_grupos`
5. Nesta V1, um grupo tem exatamente 2 usuários esperados (o casal), mas o schema não impõe esse limite tecnicamente

---

## 7. Estrutura de Telas (V1)

1. **Login / Cadastro** — email e senha
2. **Onboarding** (só no primeiro acesso) — criar grupo ou entrar com código
3. **Lista principal** — itens agrupados por categoria (ordenados por `ordem`), cada item com checkbox (`comprado`), campo de adicionar item rápido no topo com seletor de categoria
4. **Gerenciar categorias** — tela simples para adicionar nova categoria (entra no fim da lista automaticamente)

Não há tela de edição de item ou reordenação de categoria nesta versão (ver 3.4).

---

## 8. Ordem de Construção Recomendada

Construir e validar nesta sequência, não em paralelo:

1. Setup do projeto Supabase: rodar todo o schema SQL (seção 3) + RLS (seção 4) direto no SQL editor do Supabase, testar manualmente antes de tocar em frontend
2. Autenticação + criação/entrada em grupo (React, sem estilo ainda)
3. CRUD de item funcionando **sem** realtime — validar com um único usuário que criar, marcar e "deletar" (soft delete) funcionam corretamente, incluindo a regra de duplicata (3.2)
4. Adicionar Realtime subscription — só depois que a base CRUD estiver validada
5. PWA: manifest.json + service worker, por último — é a camada cosmética/de instalação, não afeta lógica de negócio

---

## 9. Riscos e Decisões Já Fechadas (não reabrir sem motivo novo)

- **Realtime é obrigatório**, não opcional — uso simultâneo dentro do mercado é o caso de uso central
- **Categorias são copiadas por grupo no seed**, nunca uma tabela global compartilhada e editável
- **Delete é sempre soft delete** — nunca `DELETE` físico em `itens`
- **Duplicata é resolvida por reaproveitamento de linha** (reset de `comprado`), não por bloqueio de inserção
- **Sem edição de nome de item ou reordenação de categoria** nesta versão — reduz superfície de conflito de edição simultânea
