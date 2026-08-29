import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useItensRealtime } from '../hooks/useItensRealtime'

function IconePlus() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

function IconeLixeira() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6" />
    </svg>
  )
}

export default function Lista({ grupoId }) {
  const [categorias, setCategorias] = useState([])
  const [novoNome, setNovoNome] = useState('')
  const [novaCategoria, setNovaCategoria] = useState('')
  const [ocultarComprados, setOcultarComprados] = useState(false)
  const { itens, adicionarItem, marcarComprado, removerItem } = useItensRealtime(grupoId)

  useEffect(() => {
    supabase
      .from('categorias')
      .select('*')
      .eq('grupo_id', grupoId)
      .eq('deletado', false)
      .order('ordem')
      .then(({ data }) => {
        setCategorias(data ?? [])
        setNovaCategoria(data?.[0]?.id ?? '')
      })
  }, [grupoId])

  async function enviarNovoItem(e) {
    e.preventDefault()
    const nome = novoNome.trim()
    if (!nome || !novaCategoria) return
    const { error } = await adicionarItem(novaCategoria, nome)
    if (error) return alert('Não foi possível adicionar o item: ' + error.message)
    setNovoNome('')
  }

  const totalItens = itens.length
  const compradosItens = itens.filter((i) => i.comprado).length
  const progressoPct = totalItens > 0 ? Math.round((compradosItens / totalItens) * 100) : 0

  return (
    <>
      {totalItens > 0 && (
        <div className="progress-bar-wrap">
          <div className="progress-bar-labels">
            <span>{compradosItens} de {totalItens} comprados</span>
            <span>{progressoPct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressoPct}%` }} />
          </div>
          <button type="button" className="btn-toggle-comprados" onClick={() => setOcultarComprados((v) => !v)}>
            {ocultarComprados ? 'Mostrar todos' : 'Ocultar comprados'}
          </button>
        </div>
      )}

      <div className="card add-bar-card">
        <form className="add-bar-form" onSubmit={enviarNovoItem}>
          <input
            type="text"
            placeholder="Adicionar item..."
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
          />
          <select value={novaCategoria} onChange={(e) => setNovaCategoria(e.target.value)}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-icon" aria-label="Adicionar" title="Adicionar">
            <IconePlus />
          </button>
        </form>
      </div>

      {totalItens === 0 ? (
        <div className="empty-state">
          <p>Nenhum item ainda. Adicione o primeiro acima.</p>
        </div>
      ) : (
        categorias.map((categoria) => {
          const itensDaCategoria = itens.filter((i) => i.categoria_id === categoria.id)
          if (itensDaCategoria.length === 0) return null
          const comprados = itensDaCategoria.filter((i) => i.comprado).length
          const itensVisiveis = ocultarComprados
            ? itensDaCategoria.filter((i) => !i.comprado)
            : itensDaCategoria
          if (itensVisiveis.length === 0) return null
          return (
            <div key={categoria.id} className="card categoria-card">
              <div className="categoria-header">
                <div className="categoria-header-left">
                  <span className="categoria-header-nome">{categoria.nome}</span>
                </div>
                <span className="categoria-badge">{comprados}/{itensDaCategoria.length}</span>
              </div>
              <ul className="item-list">
                {itensVisiveis.map((item) => (
                  <li key={item.id} className="item-row">
                    <label>
                      <input
                        type="checkbox"
                        checked={item.comprado}
                        onChange={(e) => marcarComprado(item.id, e.target.checked)}
                      />
                      <span className={item.comprado ? 'item-nome comprado' : 'item-nome'}>{item.nome}</span>
                    </label>
                    <button className="btn-remover" onClick={() => removerItem(item.id)} aria-label="Remover" title="Remover">
                      <IconeLixeira />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      )}
    </>
  )
}
