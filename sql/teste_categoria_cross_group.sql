-- teste_categoria_cross_group.sql
-- Prova o gap não coberto por teste_limites_grupo.sql: a policy de UPDATE de
-- `categorias` (setup.sql) não tem WITH CHECK explícito, ao contrário de
-- `itens` (que ganhou WITH CHECK em seguranca_limites_grupo.sql). Sem
-- WITH CHECK explícito, o Postgres reusa o USING como check da linha nova —
-- este script prova que isso realmente barra: (1) mover sua própria
-- categoria pra um grupo que você não participa, (2) escrever numa
-- categoria de outro grupo direto pelo id.
--
-- COMO USAR:
-- 1. Preencha v_usuario_a com o UUID do seu usuário logado (auth.users).
-- 2. Rode este bloco inteiro no SQL editor do Supabase.
-- 3. Termina em rollback: não deixa lixo no banco (nem o grupo estranho).

begin;

do $$
declare
  v_usuario_a uuid := '00000000-0000-0000-0000-000000000000'; -- TROCAR pelo seu UUID (select auth.uid())
  v_grupo_a uuid;
  v_categoria_a uuid;
  v_grupo_estranho uuid;
  v_categoria_estranha uuid;
  v_grupo_id_depois uuid;
  v_nome_depois text;
  v_count integer;
  v_erro text;
begin
  select grupo_id into v_grupo_a from usuarios_grupos where usuario_id = v_usuario_a limit 1;
  if v_grupo_a is null then
    raise exception 'Preencha v_usuario_a com uma conta que já tem grupo.';
  end if;
  select id into v_categoria_a from categorias where grupo_id = v_grupo_a and deletado = false limit 1;

  -- Grupo estranho criado como postgres (bypassa RLS), usuário A não é membro dele.
  insert into grupos (nome) values ('__grupo_estranho_categoria_teste__') returning id into v_grupo_estranho;
  insert into categorias (grupo_id, nome, ordem) values (v_grupo_estranho, 'Cat estranha', 1)
    returning id into v_categoria_estranha;

  perform set_config('request.jwt.claims', json_build_object('sub', v_usuario_a)::text, true);
  set local role authenticated;

  -- 1. Tentar mover a PRÓPRIA categoria pra dentro do grupo estranho
  -- Esperado: RLS barra na hora com 42501 (mais forte que só filtrar linhas).
  begin
    update categorias set grupo_id = v_grupo_estranho where id = v_categoria_a;
    raise exception 'FALHA: usuário conseguiu mover a própria categoria pra grupo estranho (WITH CHECK implícito não bloqueou)';
  exception
    when insufficient_privilege then null; -- esperado
  end;
  select grupo_id into v_grupo_id_depois from categorias where id = v_categoria_a;
  if v_grupo_id_depois != v_grupo_a then
    raise exception 'FALHA: categoria mudou de grupo mesmo com erro reportado';
  end if;

  -- 2. Tentar escrever direto na categoria do grupo estranho (por id, mesmo sem enxergar via select)
  -- Esperado: a linha nem entra no conjunto alvo (USING filtra), 0 linhas afetadas, sem erro.
  update categorias set nome = 'hackeado' where id = v_categoria_estranha;
  select nome into v_nome_depois from categorias where id = v_categoria_estranha;
  if v_nome_depois = 'hackeado' then
    raise exception 'FALHA: usuário conseguiu renomear categoria de outro grupo';
  end if;

  -- 3. Confirma que a categoria estranha não aparece nem em select
  select count(*) into v_count from categorias where id = v_categoria_estranha;
  if v_count != 0 then raise exception 'FALHA: usuário enxerga categoria estranha via select'; end if;

  raise notice 'TODOS OS TESTES PASSARAM: categorias.grupo_id/update protegido contra cross-group mesmo sem WITH CHECK explícito';
end $$;

rollback;
