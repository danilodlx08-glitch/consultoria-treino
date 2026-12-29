import { Link } from 'react-router-dom'
import {
  BadgeCheck,
  Dumbbell,
  Lock,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'
import BrandFrame from '../components/BrandFrame.jsx'
import { WHATSAPP_NUMBER } from '../storage'

const benefits = [
  { icon: Dumbbell, title: 'Treino A a E', text: 'Planilha completa, objetiva e pronta para usar na academia.' },
  { icon: PlayCircle, title: 'Vídeos de cada movimento', text: 'Consulte a execução correta em segundos, direto do celular.' },
  { icon: Smartphone, title: 'Feito para o celular', text: 'Interface rápida para consultar séries e repetições entre as séries.' },
  { icon: ShieldCheck, title: 'Acompanhamento real', text: 'Ajustes e suporte direto com o personal via WhatsApp.' },
]

const fixedPlan = {
  name: 'Plano Mensal',
  price: 149.99,
  description: 'Consultoria individual de treino online com periodização, ajustes semanais e acompanhamento direto com Danilo Lopes.',
  includes: [
    'Planilhas personalizadas de A a E',
    'Ajustes conforme evolução',
    'Vídeos ilustrativos de cada movimento',
    'Suporte direto via WhatsApp',
  ],
}

export default function LandingPage() {
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    'Olá Danilo! Tenho interesse na consultoria online de treino.'
  )}`

  return (
    <div className="min-h-dvh bg-ink-950 text-zinc-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.12),_transparent_42%)]" />
      <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-center px-4 py-3">
          <Logo className="h-11 w-11" showText />
        </div>
      </header>

      <main className="relative mx-auto max-w-md px-4 pb-28 pt-6 text-center flex flex-col items-center">
        
        {/* BOTÃO DE LOGIN DO ALUNO EM DESTAQUE MÁXIMO NO TOPO */}
        <div className="w-full mb-8">
          <Link
            to="/aluno"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gold-400 px-4 py-4 text-sm font-extrabold uppercase tracking-wide text-ink-950 shadow-gold hover:bg-gold-300 transition-all border border-gold-300/50"
          >
            <Lock size={18} />
            Área do Aluno — Fazer Login
          </Link>
        </div>

        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-gold-300">
          <Sparkles size={12} />
          Consultoria online
        </p>
        <h1 className="font-display text-4xl uppercase leading-[0.95] tracking-wide">
          Treino com método.
          <span className="block text-gold-400">Resultado com constância.</span>
        </h1>
        <p className="mt-4 text-sm leading-6 text-zinc-400 max-w-xs">
          Consultoria de treino online com acompanhamento individual. Visual limpo, foco em musculação e acesso rápido às fichas na academia.
        </p>

        {/* CARTÃO DE APRESENTAÇÃO COM A LOGO AMPLIADA E DESTACADA */}
        <BrandFrame className="mt-8 p-6 w-full">
          <div className="flex flex-col items-center gap-4 text-center">
            <Logo className="h-40 w-40 shadow-xl" />
            <div>
              <p className="font-display text-2xl uppercase tracking-wide text-white">Danilo Lopes</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-gold-400">Personal Trainer</p>
              <p className="mt-3 inline-flex items-center justify-center gap-2 text-sm text-zinc-300">
                <BadgeCheck size={16} className="text-gold-400" />
                CREF 17249 G-ES
              </p>
            </div>
          </div>
        </BrandFrame>

        <section className="mt-8 w-full text-left">
          <BrandFrame className="p-5 shadow-gold">
            <p className="text-[11px] uppercase tracking-[0.24em] text-gold-400">Investimento</p>
            <h2 className="mt-2 font-display text-3xl uppercase text-white">{fixedPlan.name}</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{fixedPlan.description}</p>
            <p className="mt-5 font-display text-5xl text-gold-400">R$ 149,99</p>
            <ul className="mt-5 space-y-2">
              {fixedPlan.includes.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-zinc-350">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-3.5 text-sm font-semibold uppercase tracking-wide text-ink-950"
            >
              <MessageCircle size={18} />
              Garantir Minha Vaga
            </a>
          </BrandFrame>
        </section>

        <section className="mt-8 grid gap-3 w-full">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-white/5 bg-ink-800/70 p-4 text-center flex flex-col items-center">
              <div className="mb-2 flex items-center justify-center gap-2 text-gold-400">
                <Icon size={18} />
                <h3 className="font-display text-lg uppercase">{title}</h3>
              </div>
              <p className="text-sm leading-6 text-zinc-400">{text}</p>
            </div>
          ))}
        </section>

        {/* PAINEL DO PERSONAL DISCRETO LÁ EM BAIXO */}
        <div className="mt-12 flex flex-col items-center justify-center w-full max-w-sm mx-auto gap-3">
          <Link
            to="/personal"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold-400/20 bg-ink-900/60 px-4 py-3 text-xs font-medium uppercase tracking-wide text-zinc-400 hover:text-zinc-200 hover:bg-gold-500/10 transition-all"
          >
            Painel do Personal
          </Link>
        </div>
      </main>
    </div>
  )
}
