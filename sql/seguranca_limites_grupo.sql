-- Auditoria de segurança: fecha entrada em grupo por nome/uuid, escrita cruzada em
-- itens e falta de validação em adicionar_item. Rodar inteiro no SQL editor do
-- Supabase, depois de setup.sql e ajuste_grupo_nome.sql.

-- ============================================================
-- 1. Código de convite (fecha achados 1 e 1b)
-- ============================================================

alter table grupos add column codigo_convite text;
update grupos set codigo_convite = encode(gen_random_bytes(6), 'hex')
  where codigo_convite is null;
alter table grupos
  alter column codigo_convite set not null,
  alter column codigo_convite set default encode(gen_random_bytes(6), 'hex');
create unique index idx_grupos_codigo on grupos (codigo_convite);

create or replace function entrar_grupo_por_codigo(p_codigo text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grupo_id uuid;
begin
  select id into v_grupo_id from grupos
    where codigo_convite = lower(trim(p_codigo));

  if v_grupo_id is null then
    raise exception 'Código inválido.';
  end if;

  insert into usuarios_grupos (usuario_id, grupo_id) values (auth.uid(), v_grupo_id)
  on conflict do nothing;

  return v_grupo_id;
end;
$$;

drop function if exists entrar_grupo_por_nome(text);
drop policy "insert_propria_associacao" on usuarios_grupos;

-- ============================================================
-- 2. itens — fechar a direção de escrita (achado 2)
-- ============================================================

drop policy "update_itens_do_grupo" on itens;
create policy "update_itens_do_grupo" on itens for update
  using      (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()))
  with check (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

revoke update on itens from authenticated;
grant  update (comprado, deletado, atualizado_em) on itens to authenticated;

-- ============================================================
-- 3. adicionar_item — validar dentro da função (achado 3)
-- ============================================================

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
  if not exists (
    select 1 from usuarios_grupos where usuario_id = auth.uid() and grupo_id = p_grupo_id
  ) then
    raise exception 'Sem acesso a este grupo.';
  end if;

  if not exists (
    select 1 from categorias where id = p_categoria_id and grupo_id = p_grupo_id
  ) then
    raise exception 'Categoria inválida para este grupo.';
  end if;

  if trim(p_nome) = '' or length(trim(p_nome)) > 120 then
    raise exception 'Nome do item inválido.';
  end if;

  v_nome_normalizado := lower(trim(regexp_replace(p_nome, '\s+', ' ', 'g')));

  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  values (p_grupo_id, p_categoria_id, trim(p_nome), v_nome_normalizado, auth.uid())
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do update set comprado = false, atualizado_em = now()
  returning * into v_item;

  return v_item;
end;
$$;
