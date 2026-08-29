-- Ajuste: nome de grupo único + entrada por nome (em vez de código/uuid)
-- Rodar inteiro no SQL editor do Supabase, depois de setup.sql.
-- Se falhar com "duplicate key value violates unique constraint idx_grupos_nome",
-- renomeie os grupos duplicados manualmente e rode de novo.

create unique index idx_grupos_nome
  on grupos (lower(trim(regexp_replace(nome, '\s+', ' ', 'g'))));

create or replace function criar_grupo(nome text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grupo_id uuid;
begin
  if trim(nome) = '' then
    raise exception 'Informe um nome para o grupo.';
  end if;

  begin
    insert into grupos (nome) values (trim(nome)) returning id into v_grupo_id;
  exception
    when unique_violation then
      raise exception 'Já existe um grupo com esse nome.';
  end;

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

-- entrar_grupo_por_nome: resolve nome -> id e cria o vínculo. security definer porque a
-- policy select_proprio_grupo impede o cliente de enxergar um grupo do qual ainda não participa.
create or replace function entrar_grupo_por_nome(p_nome text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grupo_id uuid;
  v_nome_normalizado text;
begin
  v_nome_normalizado := lower(trim(regexp_replace(p_nome, '\s+', ' ', 'g')));

  select id into v_grupo_id from grupos
    where lower(trim(regexp_replace(nome, '\s+', ' ', 'g'))) = v_nome_normalizado;

  if v_grupo_id is null then
    raise exception 'Grupo não encontrado.';
  end if;

  insert into usuarios_grupos (usuario_id, grupo_id) values (auth.uid(), v_grupo_id)
  on conflict do nothing;

  return v_grupo_id;
end;
$$;
