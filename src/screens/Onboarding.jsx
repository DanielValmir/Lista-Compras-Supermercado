import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Onboarding({ grupos, onGrupoDefinido, onCancelar }) {
  const [nomeGrupo, setNomeGrupo] = useState('')
  const [codigoBusca, setCodigoBusca] = useState('')
  const [erro, setErro] = useState(null)
  const [codigoCopiado, setCodigoCopiado] = useState(null)

  const hasGrupos = grupos?.length > 0

  async function criarGrupo(e) {
    e.preventDefault()
    setErro(null)
    const { data, error } = await supabase.rpc('criar_grupo', { nome: nomeGrupo })
    if (error) return setErro(error.message)
    onGrupoDefinido(data)
  }

  async function entrarGrupo(e) {
    e.preventDefault()
    setErro(null)
    const { data, error } = await supabase.rpc('entrar_grupo_por_codigo', { p_codigo: codigoBusca })
    if (error) return setErro(error.message)
    onGrupoDefinido(data)
  }

  function copiarCodigo(codigo) {
    navigator.clipboard.writeText(codigo)
    setCodigoCopiado(codigo)
    setTimeout(() => setCodigoCopiado(null), 1500)
  }

  return (
    <>
      <div className="onboarding-header">
        <div className="page-header-title-row">
          <h1 className="page-header-title">{hasGrupos ? 'Grupos' : 'Bem-vindo(a)'}</h1>
        </div>
        <p className="onboarding-subtitle">Crie um grupo ou entre em um existente para compartilhar sua lista.</p>
      </div>

      {hasGrupos && (
        <div className="card grupos-card">
          <h3>Meus grupos</h3>
          {grupos.map((g) => (
            <div key={g.id} className="grupo-item">
              <button type="button" className="grupo-item-nome" onClick={() => onGrupoDefinido(g.id)}>
                <span>{g.nome}</span>
                <span className="grupo-item-seta">→</span>
              </button>
              {g.codigo && (
                <button
                  type="button"
                  className="ghost grupo-item-codigo"
                  onClick={() => copiarCodigo(g.codigo)}
                >
                  {codigoCopiado === g.codigo ? 'Copiado!' : `Código: ${g.codigo}`}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <form className="card onboarding-card" onSubmit={criarGrupo}>
        <h3>Criar um novo grupo</h3>
        <div className="field">
          <label htmlFor="onboarding-nome-grupo">Nome do grupo</label>
          <input
            id="onboarding-nome-grupo"
            type="text"
            placeholder="Ex.: Casa"
            value={nomeGrupo}
            onChange={(e) => setNomeGrupo(e.target.value)}
          />
        </div>
        <button type="submit">Criar grupo</button>
      </form>

      <form className="card onboarding-card" onSubmit={entrarGrupo}>
        <h3>Entrar em grupo existente</h3>
        <div className="field">
          <label htmlFor="onboarding-codigo-grupo">Código do grupo</label>
          <input
            id="onboarding-codigo-grupo"
            type="text"
            placeholder="Ex.: AB12CD"
            value={codigoBusca}
            onChange={(e) => setCodigoBusca(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-secondary">Entrar</button>
      </form>

      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}

      {onCancelar && (
        <button type="button" className="ghost voltar-link" onClick={onCancelar}>
          Voltar para a lista
        </button>
      )}
    </>
  )
}
