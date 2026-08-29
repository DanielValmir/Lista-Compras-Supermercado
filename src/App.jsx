import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Login from './screens/Login'
import Onboarding from './screens/Onboarding'
import Lista from './screens/Lista'
import AdicionarItem from './screens/AdicionarItem'
import Categorias from './screens/Categorias'
import Header from './components/Header'

const HEADERS = {
  lista: { titulo: 'Lista de compras' },
  adicionar: { titulo: 'Adicionar item' },
  categorias: { titulo: 'Categorias' },
}

export default function App() {
  const [sessao, setSessao] = useState(undefined) // undefined = carregando
  const [grupos, setGrupos] = useState(undefined)
  const [grupoId, setGrupoId] = useState(undefined)
  const [tela, setTela] = useState('lista') // 'lista' | 'adicionar' | 'categorias' | 'onboarding'

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessao(session)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function carregarGrupos() {
    const { data } = await supabase.from('usuarios_grupos').select('grupo_id, grupos(nome, codigo_convite)')
    return (data ?? []).map((g) => ({ id: g.grupo_id, nome: g.grupos?.nome ?? '', codigo: g.grupos?.codigo_convite ?? '' }))
  }

  useEffect(() => {
    if (!sessao) return
    carregarGrupos().then((lista) => {
      setGrupos(lista)
      const salvo = localStorage.getItem('grupoId')
      const valido = lista.find((g) => g.id === salvo)
      setGrupoId(valido ? salvo : lista[0]?.id ?? null)
    })
  }, [sessao])

  useEffect(() => {
    if (grupoId) localStorage.setItem('grupoId', grupoId)
  }, [grupoId])

  function logout() {
    supabase.auth.signOut()
  }

  async function grupoDefinido(id) {
    setGrupos(await carregarGrupos())
    setGrupoId(id)
    setTela('lista')
  }

  if (sessao === undefined || (sessao && grupoId === undefined)) return null
  if (!sessao) return <Login />
  if (!grupoId || tela === 'onboarding') {
    return (
      <Onboarding
        grupos={grupos ?? []}
        onGrupoDefinido={grupoDefinido}
        onCancelar={grupoId ? () => setTela('lista') : undefined}
      />
    )
  }

  const grupoAtual = grupos?.find((g) => g.id === grupoId)
  const cabecalho = HEADERS[tela] ?? HEADERS.lista

  return (
    <>
      <Header
        titulo={cabecalho.titulo}
        grupoNome={grupoAtual?.nome}
        tela={tela}
        onTrocarGrupo={() => setTela('onboarding')}
        onAdicionarItem={() => setTela('adicionar')}
        onGerenciarCategorias={() => setTela('categorias')}
        onIrLista={() => setTela('lista')}
        onLogout={logout}
      />
      {tela === 'lista' && <Lista grupoId={grupoId} />}
      {tela === 'adicionar' && <AdicionarItem grupoId={grupoId} onVoltar={() => setTela('lista')} />}
      {tela === 'categorias' && <Categorias grupoId={grupoId} onVoltar={() => setTela('lista')} />}
    </>
  )
}
