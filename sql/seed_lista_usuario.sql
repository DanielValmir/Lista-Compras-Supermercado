-- seed_lista_usuario.sql
-- One-off script to populate a specific group with predefined shopping list items.
--
-- COMO USAR:
-- 1. Abra o Supabase SQL Editor
-- 2. Cole este script inteiro e clique "Run"
-- 3. Pronto! O script detecta seu user ID automaticamente e encontra seu grupo.
-- 4. Abra o app e veja os itens aparecerem na tela de lista.

do $$
declare
  v_grupo_id uuid;
  v_usuario_id uuid := '00000000-0000-0000-0000-000000000000'; -- TROCAR pelo seu UUID (select auth.uid())
  v_outros_categoria_id uuid;
  v_max_ordem integer;
begin
  -- Buscar o grupo do usuário atual
  select grupo_id into v_grupo_id
  from usuarios_grupos
  where usuario_id = v_usuario_id
  limit 1;

  if v_grupo_id is null then
    raise exception 'Usuário não está vinculado a nenhum grupo. Crie um grupo primeiro.';
  end if;
  -- Criar categoria 'Outros' se não existir (para "Tesoura")
  select id into v_outros_categoria_id
  from categorias
  where grupo_id = v_grupo_id and nome = 'Outros';

  if v_outros_categoria_id is null then
    -- Achar a maior ordem existente
    select coalesce(max(ordem), 0) into v_max_ordem
    from categorias
    where grupo_id = v_grupo_id;

    -- Inserir 'Outros' com ordem = max + 1
    insert into categorias (grupo_id, nome, ordem, is_padrao)
    values (v_grupo_id, 'Outros', v_max_ordem + 1, false)
    returning id into v_outros_categoria_id;
  end if;

  -- Hortifruti: Frutas, Batata, Salada
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Hortifruti'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Frutas'), ('Batata'), ('Salada')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Açougue: Frango, Frango desfiado, Atum, Sardinha, Ovo
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Açougue'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Frango'), ('Frango desfiado'), ('Atum'), ('Sardinha'), ('Ovo')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Laticínios: Leite, Leite Vegetal, Leite em pó, Manteiga, Requeijão, Queijo, Ricotta, Iogurte, Creme de ricota light
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Laticínios'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Leite'), ('Leite Vegetal'), ('Leite em pó'), ('Manteiga'), ('Requeijão'), ('Queijo'), ('Ricotta'), ('Iogurte'), ('Creme de ricota light')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Mercearia: Café, Filtro de café, Nescafé, Suco de uva, Chá, Pão integral, Arroz, Farelo de aveia, Granola, Pipoca, Bolacha, Doce de leite, Cacau, Tapioca, Torrada, Azeite de oliva, Vinagre de álcool, Óleo, Guardanapo
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Mercearia'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Café'), ('Filtro de café'), ('Nescafé'), ('Suco de uva'), ('Chá'), ('Pão integral'), ('Arroz'), ('Farelo de aveia'), ('Granola'), ('Pipoca'), ('Bolacha'), ('Doce de leite'), ('Cacau'), ('Tapioca'), ('Torrada'), ('Azeite de oliva'), ('Vinagre de álcool'), ('Óleo'), ('Guardanapo')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Limpeza: Detergente, Sabão líquido, Sabão em barra, Amaciante, Água sanitária, X14 cloro, Cif, Álcool, Álcool perfumado, Aromatizante, SBP, Esponja de louça, Saco de lixo 15L
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Limpeza'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Detergente'), ('Sabão líquido'), ('Sabão em barra'), ('Amaciante'), ('Água sanitária'), ('X14 cloro'), ('Cif'), ('Álcool'), ('Álcool perfumado'), ('Aromatizante'), ('SBP'), ('Esponja de louça'), ('Saco de lixo 15L')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Higiene: Sabonete líquido, Papel higiênico, Lenço umedecido, Fio dental, Creme dental, Creme de Barbear, Cotonete, Absorvente, Talco, Desodorante, Cortador de Unhas
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Higiene'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Sabonete líquido'), ('Papel higiênico'), ('Lenço umedecido'), ('Fio dental'), ('Creme dental'), ('Creme de Barbear'), ('Cotonete'), ('Absorvente'), ('Talco'), ('Desodorante'), ('Cortador de Unhas')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Bebidas: Refri, Água, Suco
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         (select id from categorias where grupo_id = v_grupo_id and nome = 'Bebidas'),
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Refri'), ('Água'), ('Suco')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  -- Outros: Tesoura
  insert into itens (grupo_id, categoria_id, nome, nome_normalizado, criado_por)
  select v_grupo_id,
         v_outros_categoria_id,
         item,
         lower(trim(regexp_replace(item, '\s+', ' ', 'g'))),
         v_usuario_id
  from (values ('Tesoura')) t(item)
  on conflict (grupo_id, categoria_id, nome_normalizado) where deletado = false
  do nothing;

  raise notice 'Lista de compras inserida com sucesso! Total de categorias: 8 (7 padrão + Outros)';
end $$;
