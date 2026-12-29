import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Shield } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../auth.jsx'

export default function AdminLogin() {
  const { loginAdmin } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!(await loginAdmin(email, password))) {
      setError('E-mail ou senha de administrador inválidos.')
      return
    }
    navigate('/personal/painel')
  }

  return (
    <div className="min-h-dvh bg-ink-950 px-4 py-8">
      <div className="mx-auto max-w-md">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400">
          <ArrowLeft size={16} />
          Voltar
        </Link>
        <Logo className="h-14 w-14" showText />
        <h1 className="mt-8 font-display text-3xl uppercase">Painel do Personal</h1>
        <p className="mt-2 text-sm text-zinc-400">Acesso exclusivo para gestao de treinos, alunos e vendas.</p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block text-xs uppercase tracking-[0.18em] text-gold-400">
            E-mail do administrador
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-ink-800 px-4 py-3 text-sm text-white"
              placeholder="seu@email.com"
            />
          </label>
          <label className="block text-xs uppercase tracking-[0.18em] text-gold-400">
            Senha do administrador
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-ink-800 px-4 py-3 text-sm text-white"
              placeholder="********"
            />
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-3.5 text-sm font-semibold uppercase tracking-wide text-ink-950"
          >
            <Shield size={16} />
            Entrar no Painel
          </button>
        </form>
      </div>
    </div>
  )
}
