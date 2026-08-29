-- Corrige bug: ordem de categoria era calculada no client
-- (categorias.at(-1)?.ordem + 1), sem atomicidade — dois usuários criando
-- categoria ao mesmo tempo podiam gerar `ordem` duplicado. RPC trava a
-- linha do grupo (sempre existe) pra serializar inserts concorrentes,
-- mesmo padrão de adicionar_item.

create or replace function adicionar_categoria(p_grupo_id uuid, p_nome text)
returns categorias
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ordem integer;
  v_categoria categorias;
begin
  if not exists (
    select 1 from usuarios_grupos where usuario_id = auth.uid() and grupo_id = p_grupo_id
  ) then
    raise exception 'Sem acesso a este grupo.';
  end if;

  perform 1 from grupos where id = p_grupo_id for update;

  select coalesce(max(ordem), 0) + 1 into v_ordem
  from categorias where grupo_id = p_grupo_id;

  insert into categorias (grupo_id, nome, ordem)
  values (p_grupo_id, trim(p_nome), v_ordem)
  returning * into v_categoria;

  return v_categoria;
end;
$$;
