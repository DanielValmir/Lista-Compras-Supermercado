-- Corrige bug: nome de categoria só era validado no client (Categorias.jsx),
-- uma chamada direta à API (bypass da UI) podia inserir nome vazio ou gigante.
-- Mesmo limite usado em adicionar_item (120 chars) pra consistência.

alter table categorias
  add constraint categorias_nome_valido check (length(trim(nome)) > 0 and length(nome) <= 120);
