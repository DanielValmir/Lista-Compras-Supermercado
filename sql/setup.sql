-- Lista de Compras Compartilhada — schema + RLS + funções RPC
-- Rodar inteiro no SQL editor do Supabase, em ordem, antes de tocar no frontend.

-- ============================================================
-- 1. SCHEMA (spec seção 3)
-- ============================================================

create table grupos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  criado_em timestamptz not null default now()
);

create table usuarios_grupos (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  grupo_id uuid not null references grupos(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, grupo_id)
);

create table categorias (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id) on delete cascade,
  nome text not null,
  ordem integer not null,
  is_padrao boolean not null default false,
  criado_em timestamptz not null default now()
);

create table itens (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id) on delete cascade,
  categoria_id uuid not null references categorias(id) on delete cascade,
  nome text not null,
  nome_normalizado text not null,
  comprado boolean not null default false,
  deletado boolean not null default false,
  criado_por uuid not null references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index idx_itens_grupo on itens(grupo_id) where deletado = false;

-- Índice único parcial (decisão de implementação #1): habilita on conflict
-- no dedup da função adicionar_item, atômico contra corrida de dois clientes.
create unique index idx_itens_normalizado on itens(grupo_id, categoria_id, nome_normalizado) where deletado = false;

-- ============================================================
-- 2. RLS (spec seção 4)
-- ============================================================

alter table grupos enable row level security;
alter table categorias enable row level security;
alter table itens enable row level security;
alter table usuarios_grupos enable row level security;

create policy "select_proprio_grupo" on grupos for select
  using (id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "select_categorias_do_grupo" on categorias for select
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "insert_categorias_do_grupo" on categorias for insert
  with check (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "update_categorias_do_grupo" on categorias for update
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "delete_categorias_do_grupo" on categorias for delete
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "select_itens_do_grupo" on itens for select
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "insert_itens_do_grupo" on itens for insert
  with check (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "update_itens_do_grupo" on itens for update
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "select_proprias_associacoes" on usuarios_grupos for select
  using (usuario_id = auth.uid());

-- Um usuário pode inserir sua própria associação (necessário para "entrar em grupo" via uuid, seção 6.4)
create policy "insert_propria_associacao" on usuarios_grupos for insert
  with check (usuario_id = auth.uid());

-- ============================================================
-- 3. FUNÇÕES RPC (decisão de implementação #1)
-- ============================================================

-- criar_grupo: grupo + vínculo + seed de 7 categorias, tudo atômico (security definer
-- porque o criador ainda não está em usuarios_grupos quando insere o grupo).
create or replace function criar_grupo(nome text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grupo_id uuid;
begin
  insert into grupos (nome) values (nome) returning id into v_grupo_id;

  insert into usuarios_grupos (usuario_id, grupo_id) values (auth.uid(), v_grupo_id);

  insert into categorias (grupo_id, nome, ordem, is_padrao) values
    (v_grupo_id, 'Hortifruti', 1, true),
    (v_grupo_id, 'Açougue', 2, true),
    (v_grupo_id, 'Laticínios', 3, true),
    (v_grupo_id, 'Mercearia', 4, true),
    (v_grupo_id, 'Limpeza', 5, true),
    (v_grupo_id, 'Higiene', 6, true),
    (v_grupo_id, 'Bebidas', 7, true);

  return v_grupo_id;
end;
$$;

-- adicionar_item: normaliza nome + dedup atômico via upsert no índice único parcial (3.2, 3.3)
create or replace function adicionar_item(p_grupo_id uuid, p_categoria_id uuid, p_nome text)
returns itens
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome_normalizado text;
  v_item itens;
begin
  v_nome_normalizado := lower(trim(regexp_replace(p_nome, '\s+', ' ', 'g')));

  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  values (p_grupo_id, p_categoria_id, trim(p_nome), v_nome_normalizado, auth.uid())
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do update set comprado = false, atualizado_em = now()
  returning * into v_item;

  return v_item;
end;
$$;
