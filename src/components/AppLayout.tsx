import * as React from "react"
import { NavLink } from "react-router-dom"
import {
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"

interface AppLayoutProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
  actions?: React.ReactNode
}

const navItems = [
  {
    label: "Dashboard",
    to: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Pacientes",
    to: "/pacientes",
    icon: Users,
  },
]

export function AppLayout({
  children,
  title,
  subtitle,
  actions,
}: AppLayoutProps) {
  const { user, nutricionista, signOut } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const displayName = nutricionista?.nome || user?.name || "Nutricionista"
  const displayEmail = nutricionista?.email || user?.email || ""
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")

  return (
    <div className="min-h-screen bg-emerald-50/40 text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b-2 border-emerald-200/80 bg-white px-5 lg:hidden">
        <BrandLogo size="sm" label="Nutri takayasu" />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Abrir menu"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5 text-slate-700" />
          ) : (
            <Menu className="h-5 w-5 text-slate-700" />
          )}
        </Button>
      </header>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Sidebar — no mobile abre da direita para a esquerda (alinhado ao botão); no desktop fixo à esquerda */}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 left-auto z-50 flex w-72 max-w-[85vw] flex-col border-l-2 border-emerald-200/80 bg-white shadow-xl shadow-emerald-950/10 transition-transform duration-300 ease-out lg:left-0 lg:right-auto lg:border-l-0 lg:border-r-2 lg:shadow-lg lg:shadow-emerald-950/5 lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Top Logo Header */}
        <div className="flex h-22 items-center justify-between border-b-2 border-emerald-100 px-6">
          <BrandLogo size="md" label="Nutri takayasu" showSubtitle />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fechar menu"
            className="lg:hidden rounded-xl text-slate-500 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-5 py-6">
          <p className="px-3 pb-3 text-[11px] font-bold uppercase tracking-wider text-emerald-800/70">
            Menu Principal
          </p>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold border transition-all duration-150",
                      isActive
                        ? "border-emerald-700 bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                        : "border-transparent text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/80 hover:text-emerald-900"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon
                          className={cn(
                            "h-5 w-5 transition-colors",
                            isActive
                              ? "text-white"
                              : "text-emerald-600 group-hover:text-emerald-700"
                          )}
                        />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 transition-opacity",
                          isActive
                            ? "opacity-90 text-emerald-100"
                            : "opacity-0 group-hover:opacity-60 text-emerald-700"
                        )}
                      />
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* Logged-in Nutritionist Footer */}
        <div className="border-t-2 border-emerald-100 p-5 space-y-3 bg-emerald-50/40">
          <div className="flex items-center gap-3 rounded-xl bg-white p-3 border-2 border-emerald-200/80 shadow-2xs">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 font-display text-xs font-bold text-emerald-800 border border-emerald-200">
              {initials || "NT"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {displayEmail}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={signOut}
            className="w-full justify-center gap-2 rounded-xl border-2 border-emerald-200 bg-white text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 h-10 text-xs font-semibold"
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </Button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col lg:pl-72 min-w-0">
        {/* Desktop Top Header Bar */}
        {(title || actions) && (
          <header className="sticky top-0 z-20 border-b-2 border-emerald-200/80 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex min-h-22 max-w-6xl flex-col justify-center gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between lg:px-10">
              <div>
                {title && (
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && (
                <div className="flex items-center gap-3 shrink-0">{actions}</div>
              )}
            </div>
          </header>
        )}

        {/* Main Workspace Container with generous spacing from edges */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
