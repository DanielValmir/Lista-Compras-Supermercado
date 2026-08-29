-- Migração: adiciona policies de update/delete em categorias (faltavam desde o setup inicial)
create policy "update_categorias_do_grupo" on categorias for update
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));

create policy "delete_categorias_do_grupo" on categorias for delete
  using (grupo_id in (select grupo_id from usuarios_grupos where usuario_id = auth.uid()));
