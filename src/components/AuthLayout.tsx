import * as React from "react"
import { Apple, CheckCircle2, HeartPulse, ShieldCheck, Sparkles } from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"

interface AuthLayoutProps {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-emerald-50/80 via-white to-emerald-100/50 flex flex-col justify-between">
      {/* Top Bar with Logo */}
      <header className="w-full max-w-7xl mx-auto px-6 pt-6 pb-2 flex items-center justify-between">
        <BrandLogo size="md" showSubtitle />
        <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/90 border border-emerald-100 px-3.5 py-1.5 text-xs font-medium text-emerald-800 shadow-xs">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Ambiente Clínico Seguro</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Clinical/Nutritional Highlight Panel (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-10 text-white shadow-2xl shadow-emerald-900/15 relative overflow-hidden min-h-[540px]">
            {/* Decorative Soft Circles */}
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-teal-300/10 blur-2xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-xs px-3.5 py-1.5 text-xs font-semibold tracking-wide uppercase text-emerald-50">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200" />
                Gestão Inteligente para Nutricionistas
              </div>

              <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
                Transforme o acompanhamento nutricional dos seus pacientes.
              </h2>

              <p className="text-emerald-100/90 text-base leading-relaxed">
                Centralize prontuários, avaliações antropométricas, planos
                alimentares individualizados e evoluções clínicas em uma
                plataforma pensada para a sua rotina.
              </p>
            </div>

            <div className="relative z-10 space-y-3.5 my-8">
              {[
                {
                  icon: Apple,
                  title: "Planos Alimentares Personalizados",
                  desc: "Prescrição prática, organizada e adaptada à rotina do paciente.",
                },
                {
                  icon: HeartPulse,
                  title: "Evolução Antropométrica Precisa",
                  desc: "Histórico completo de consultas, medidas e composição corporal.",
                },
                {
                  icon: CheckCircle2,
                  title: "Privacidade e Segurança Total",
                  desc: "Seus dados clínicos protegidos com isolamento por profissional.",
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 p-4 transition-all hover:bg-white/15"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-emerald-100/85 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-emerald-100/80">
              <span>Nutri Takayasu © {new Date().getFullYear()}</span>
              <span>Saúde, Ciência & Nutrição</span>
            </div>
          </div>

          {/* Right Column: Auth Form Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            {children}
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full py-4 text-center text-xs text-slate-400">
        <span>Nutri Takayasu — Sistema de Gestão para Nutricionistas</span>
      </footer>
    </div>
  )
}

