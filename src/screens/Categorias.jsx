import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function IconePlus() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

function IconeEditar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeExcluir() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeConfirmar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeCancelar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Categorias({ grupoId, onVoltar }) {
  const [categorias, setCategorias] = useState([])
  const [nome, setNome] = useState('')
  const [editandoId, setEditandoId] = useState(null)
  const [nomeEdicao, setNomeEdicao] = useState('')

  async function carregar() {
    const { data } = await supabase
      .from('categorias')
      .select('*')
      .eq('grupo_id', grupoId)
      .eq('deletado', false)
      .order('ordem')
    setCategorias(data ?? [])
  }

  useEffect(() => {
    carregar()
  }, [grupoId])

  async function adicionar(e) {
    e.preventDefault()
    const nomeNovo = nome.trim()
    if (!nomeNovo) return
    const { error } = await supabase.rpc('adicionar_categoria', { p_grupo_id: grupoId, p_nome: nomeNovo })
    if (error) return alert('Não foi possível adicionar a categoria: ' + error.message)
    setNome('')
    carregar()
  }

  function iniciarEdicao(categoria) {
    setEditandoId(categoria.id)
    setNomeEdicao(categoria.nome)
  }

  function cancelarEdicao() {
    setEditandoId(null)
    setNomeEdicao('')
  }

  async function salvarEdicao(e) {
    e.preventDefault()
    const nomeNovo = nomeEdicao.trim()
    if (!nomeNovo) return
    const { error } = await supabase.from('categorias').update({ nome: nomeNovo }).eq('id', editandoId)
    if (error) return alert('Não foi possível salvar a categoria: ' + error.message)
    cancelarEdicao()
    carregar()
  }

  async function remover(categoria) {
    const confirmado = window.confirm(
      `Excluir "${categoria.nome}"? Os itens dessa categoria também serão removidos.`
    )
    if (!confirmado) return
    // ponytail: soft delete, nunca físico — mantém a regra de itens (spec 3.3)
    const { error: errItens } = await supabase
      .from('itens')
      .update({ deletado: true })
      .eq('categoria_id', categoria.id)
    if (errItens) return alert('Não foi possível excluir a categoria: ' + errItens.message)
    const { error } = await supabase.from('categorias').update({ deletado: true }).eq('id', categoria.id)
    if (error) return alert('Não foi possível excluir a categoria: ' + error.message)
    carregar()
  }

  return (
    <>
      {categorias.length === 0 ? (
        <div className="empty-state">
          <p>Nenhuma categoria ainda. Adicione a primeira abaixo.</p>
        </div>
      ) : (
        <div className="card">
          <ul className="categorias-list">
            {categorias.map((c) =>
              editandoId === c.id ? (
                <li key={c.id}>
                  <form className="add-bar-form" onSubmit={salvarEdicao}>
                    <input
                      type="text"
                      value={nomeEdicao}
                      onChange={(e) => setNomeEdicao(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn-icon" aria-label="Salvar" title="Salvar"><IconeConfirmar /></button>
                    <button type="button" className="btn-icon" aria-label="Cancelar" title="Cancelar" onClick={cancelarEdicao}><IconeCancelar /></button>
                  </form>
                </li>
              ) : (
                <li key={c.id}>
                  <span>{c.nome}</span>
                  <button type="button" className="btn-icon" aria-label="Editar" title="Editar" onClick={() => iniciarEdicao(c)}>
                    <IconeEditar />
                  </button>
                  <button type="button" className="btn-icon" aria-label="Excluir" title="Excluir" onClick={() => remover(c)}>
                    <IconeExcluir />
                  </button>
                </li>
              )
            )}
          </ul>
        </div>
      )}

      <div className="card add-bar-card">
        <form className="add-bar-form" onSubmit={adicionar}>
          <input
            type="text"
            placeholder="Nova categoria..."
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <button type="submit" className="btn-icon" aria-label="Adicionar" title="Adicionar">
            <IconePlus />
          </button>
        </form>
      </div>

      <button type="button" className="ghost voltar-link" onClick={onVoltar}>
        ← Voltar para a lista
      </button>
    </>
  )
}
