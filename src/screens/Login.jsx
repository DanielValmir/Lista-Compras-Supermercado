import { useState } from 'react'
import { supabase } from '../lib/supabase'

function OlhoAberto() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function OlhoFechado() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.24 4.24M9.2 5.3A11.5 11.5 0 0 1 12 5c7 0 11 7 11 7a13.9 13.9 0 0 1-3.4 4.1M6.3 6.9C3.7 8.6 2 12 2 12s4 7 11 7c1.3 0 2.5-.2 3.6-.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [modo, setModo] = useState('entrar') // 'entrar' | 'cadastrar'
  const [lembrar, setLembrar] = useState(true)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [emailError, setEmailError] = useState(null)
  const [senhaError, setSenhaError] = useState(null)
  const [mensagem, setMensagem] = useState(null)

  const entrando = modo === 'entrar'

  async function enviar(e) {
    e.preventDefault()
    setMensagem(null)
    const errEmail = !email ? 'Email é obrigatório' : !email.includes('@') ? 'Digite um email válido' : null
    const errSenha = !senha ? 'Senha é obrigatória' : senha.length < 6 ? 'A senha deve ter pelo menos 6 caracteres' : null
    setEmailError(errEmail)
    setSenhaError(errSenha)
    if (errEmail || errSenha) return

    const { error } = entrando
      ? await supabase.auth.signInWithPassword({ email, password: senha })
      : await supabase.auth.signUp({ email, password: senha })
    if (error) setSenhaError('E-mail ou senha inválidos.')
    else if (!entrando) setMensagem('Cadastro realizado! Verifique seu e-mail para confirmar a conta.')
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-title-row">
          <h1 className="auth-title">{entrando ? 'Oi, bem-vindo(a) de volta!' : 'Criar uma conta'}</h1>
        </div>
        <p className="auth-subtitle">
          {entrando ? 'Que bom te ver de novo, sentimos sua falta!' : 'Conecte-se com seus amigos hoje!'}
        </p>

        <form className="auth-form" onSubmit={enviar}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              placeholder="Digite seu email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setEmailError(null)
              }}
              className={emailError ? 'auth-input-erro' : ''}
            />
            {emailError && (
              <span className="auth-erro-campo" role="alert">
                {emailError}
              </span>
            )}
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="auth-senha">
              Senha
            </label>
            <div className="auth-senha-campo">
              <input
                id="auth-senha"
                type={mostrarSenha ? 'text' : 'password'}
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => {
                  setSenha(e.target.value)
                  setSenhaError(null)
                }}
                className={senhaError ? 'auth-input-erro' : ''}
              />
              <button
                type="button"
                className="auth-olho"
                onClick={() => setMostrarSenha((v) => !v)}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {mostrarSenha ? <OlhoFechado /> : <OlhoAberto />}
              </button>
            </div>
            {senhaError && (
              <span className="auth-erro-campo" role="alert">
                {senhaError}
              </span>
            )}
          </div>

          <div className="auth-linha">
            <label className="auth-lembrar">
              <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
              Lembrar de mim
            </label>
            {entrando && (
              <a className="auth-esqueci" href="#esqueci-senha">
                Esqueci a senha
              </a>
            )}
          </div>

          <button className="auth-botao" type="submit">
            {entrando ? 'Entrar' : 'Cadastrar'}
          </button>
        </form>

        {mensagem && (
          <p className="mensagem" role="status">
            {mensagem}
          </p>
        )}

        <p className="auth-rodape">
          {entrando ? 'Não tem uma conta? ' : 'Já tem uma conta? '}
          <button className="auth-troca" onClick={() => setModo(entrando ? 'cadastrar' : 'entrar')}>
            {entrando ? 'Cadastrar' : 'Entrar'}
          </button>
        </p>
      </div>
    </div>
  )
}
