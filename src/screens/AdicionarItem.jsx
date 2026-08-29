import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useItensRealtime } from '../hooks/useItensRealtime'

function IconeConfirmar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function AdicionarItem({ grupoId, onVoltar }) {
  const [categorias, setCategorias] = useState([])
  const [nomeItem, setNomeItem] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [adicionados, setAdicionados] = useState([])
  const { adicionarItem } = useItensRealtime(grupoId)

  useEffect(() => {
    supabase
      .from('categorias')
      .select('*')
      .eq('grupo_id', grupoId)
      .eq('deletado', false)
      .order('ordem')
      .then(({ data }) => {
        setCategorias(data ?? [])
        setCategoriaId(data?.[0]?.id ?? '')
      })
  }, [grupoId])

  async function enviarNovoItem(e) {
    e.preventDefault()
    const nome = nomeItem.trim()
    if (!nome || !categoriaId) return
    const { error } = await adicionarItem(categoriaId, nome)
    if (error) return alert('Não foi possível adicionar o item: ' + error.message)
    setAdicionados((atual) => [{ id: Date.now(), nome }, ...atual])
    setNomeItem('')
  }

  return (
    <>
      <form className="card form-card" onSubmit={enviarNovoItem}>
        <div className="field">
          <label htmlFor="item-nome">Item</label>
          <input
            id="item-nome"
            type="text"
            placeholder="O que você precisa comprar?"
            value={nomeItem}
            onChange={(e) => setNomeItem(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="item-categoria">Categoria</label>
          <select id="item-categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <button type="submit">Adicionar</button>
      </form>

      {adicionados.length > 0 && (
        <div>
          <p className="adicionados-titulo">Adicionados agora</p>
          <div className="adicionados-lista">
            {adicionados.map((item) => (
              <div key={item.id} className="card adicionado-item">
                <span>{item.nome}</span>
                <span className="adicionado-check"><IconeConfirmar /></span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button type="button" className="ghost voltar-link" onClick={onVoltar}>
        ← Voltar para a lista
      </button>
    </>
  )
}
