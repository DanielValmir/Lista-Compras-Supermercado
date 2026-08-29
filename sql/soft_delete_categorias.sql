-- Corrige bug: excluir categoria fazia hard-delete físico dos itens via
-- cascade (setup.sql), violando a regra de nunca fazer DELETE físico em
-- itens (spec 3.3). Categoria passa a ser soft-delete também.

alter table categorias add column deletado boolean not null default false;
