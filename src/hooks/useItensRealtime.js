import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useItensRealtime(grupoId) {
  const [itens, setItens] = useState([])

  const recarregar = useCallback(async () => {
    const { data } = await supabase
      .from('itens')
      .select('*')
      .eq('grupo_id', grupoId)
      .eq('deletado', false)
    setItens(data ?? [])
  }, [grupoId])

  useEffect(() => {
    recarregar()

    const canal = supabase
      .channel(`itens-grupo-${grupoId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'itens', filter: `grupo_id=eq.${grupoId}` },
        (payload) => {
          setItens((atual) => {
            const item = payload.new
            switch (payload.eventType) {
              case 'INSERT':
                return item.deletado ? atual : [...atual, item]
              case 'UPDATE': {
                if (item.deletado) return atual.filter((i) => i.id !== item.id)
                return atual.map((i) => (i.id === item.id ? item : i))
              }
              default:
                return atual
            }
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(canal)
    }
  }, [grupoId, recarregar])

  async function adicionarItem(categoriaId, nome) {
    const { error } = await supabase.rpc('adicionar_item', {
      p_grupo_id: grupoId,
      p_categoria_id: categoriaId,
      p_nome: nome,
    })
    return { error }
  }

  async function marcarComprado(itemId, comprado) {
    // ponytail: update otimista — sem isso o check só aparece quando o eco do Realtime volta
    setItens((atual) => atual.map((i) => (i.id === itemId ? { ...i, comprado } : i)))
    const { error } = await supabase.from('itens').update({ comprado }).eq('id', itemId)
    if (error) {
      setItens((atual) => atual.map((i) => (i.id === itemId ? { ...i, comprado: !comprado } : i)))
    }
  }

  async function removerItem(itemId) {
    const anterior = itens
    setItens((atual) => atual.filter((i) => i.id !== itemId))
    const { error } = await supabase.from('itens').update({ deletado: true }).eq('id', itemId)
    if (error) setItens(anterior)
  }

  return { itens, adicionarItem, marcarComprado, removerItem }
}
