import { useEffect, useRef, useState } from 'react'
import { useTema } from '../lib/tema'

function Engrenagem() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function Sol() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function Lua() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}

export default function Header({
  titulo,
  grupoNome,
  tela,
  onTrocarGrupo,
  onAdicionarItem,
  onGerenciarCategorias,
  onIrLista,
  onLogout,
}) {
  const [aberto, setAberto] = useState(false)
  const ref = useRef(null)
  const { efetivo, alternar } = useTema()

  useEffect(() => {
    if (!aberto) return
    function aoClicarFora(e) {
      if (ref.current && !ref.current.contains(e.target)) setAberto(false)
    }
    document.addEventListener('mousedown', aoClicarFora)
    return () => document.removeEventListener('mousedown', aoClicarFora)
  }, [aberto])

  function ir(fn) {
    return () => {
      fn()
      setAberto(false)
    }
  }

  return (
    <div className="page-header">
      <div className="page-header-text">
        <div className="page-header-title-row">
          <h1 className="page-header-title">{titulo}</h1>
        </div>
        {grupoNome && <p className="page-header-subtitle">{grupoNome}</p>}
      </div>

      <div className="page-header-acoes">
        <button
          type="button"
          className="header-engrenagem"
          onClick={alternar}
          aria-label={efetivo === 'dark' ? 'Modo claro' : 'Modo escuro'}
          title={efetivo === 'dark' ? 'Modo claro' : 'Modo escuro'}
          aria-pressed={efetivo === 'dark'}
        >
          {efetivo === 'dark' ? <Sol /> : <Lua />}
        </button>
        <div className="header-menu" ref={ref}>
          <button
            type="button"
            className="header-engrenagem"
            onClick={() => setAberto((v) => !v)}
            aria-label="Opções"
            title="Opções"
          >
            <Engrenagem />
          </button>
          {aberto && (
            <>
              <div className="header-backdrop" onClick={() => setAberto(false)} />
              <div className="header-dropdown">
                <button type="button" className="header-dropdown-item" onClick={ir(onTrocarGrupo)}>
                  Trocar de grupo
                </button>
                {tela !== 'adicionar' && (
                  <button type="button" className="header-dropdown-item" onClick={ir(onAdicionarItem)}>
                    Adicionar item
                  </button>
                )}
                {tela !== 'categorias' && (
                  <button type="button" className="header-dropdown-item" onClick={ir(onGerenciarCategorias)}>
                    Gerenciar categorias
                  </button>
                )}
                {tela !== 'lista' && (
                  <button type="button" className="header-dropdown-item" onClick={ir(onIrLista)}>
                    Voltar para a lista
                  </button>
                )}
                <button type="button" className="header-dropdown-item" onClick={ir(onLogout)}>
                  Fazer logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
