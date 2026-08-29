import { useEffect, useState } from 'react'

export function useTema() {
  const [pref, setPref] = useState(() => localStorage.getItem('tema-preferencia'))
  const [sistemaEscuro, setSistemaEscuro] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const efetivo = pref ?? (sistemaEscuro ? 'dark' : 'light')

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const ouvir = (e) => setSistemaEscuro(e.matches)
    mq.addEventListener('change', ouvir)
    return () => mq.removeEventListener('change', ouvir)
  }, [])

  useEffect(() => {
    if (pref) document.documentElement.dataset.theme = pref
    else delete document.documentElement.dataset.theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.content = efetivo === 'dark' ? '#1A1C1E' : '#FFFFFF'
  }, [pref, efetivo])

  function alternar() {
    const novo = efetivo === 'dark' ? 'light' : 'dark'
    localStorage.setItem('tema-preferencia', novo)
    setPref(novo)
  }

  return { efetivo, alternar }
}
