import * as React from "react"
import { Link } from "react-router-dom"
import {
  AlertCircle,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  Stethoscope,
  Users,
} from "lucide-react"
import { AppLayout } from "@/components/AppLayout"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { neonClient, type Consulta, type Paciente } from "@/lib/neon"

interface PacienteSemRetorno {
  id: string
  nome: string
  ultimaConsulta: string
  diasSemRetorno: number
}

function toLocalISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("T")[0].split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

function formatDateBR(isoDate: string): string {
  const datePart = isoDate.split("T")[0]
  const [y, m, d] = datePart.split("-")
  if (!y || !m || !d) return isoDate
  return `${d}/${m}/${y}`
}

export function DashboardPage() {
  const { user, nutricionista } = useAuth()

  const [totalPacientes, setTotalPacientes] = React.useState<number>(0)
  const [consultasSemana, setConsultasSemana] = React.useState<number>(0)
  const [pacientesSemRetorno, setPacientesSemRetorno] = React.useState<
    PacienteSemRetorno[]
  >([])
  const [loadingData, setLoadingData] = React.useState<boolean>(true)
  const [refreshing, setRefreshing] = React.useState<boolean>(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = React.useState<Date | null>(null)

  const displayName = nutricionista?.nome || user?.name || "Nutricionista"
  const userId = user?.id

  const fetchDashboardData = React.useCallback(
    async (isBackground = false) => {
      if (!userId) return

      if (!isBackground) {
        setLoadingData(true)
      } else {
        setRefreshing(true)
      }
      setErrorMessage(null)

      try {
        // 1. Buscar apenas pacientes da nutricionista logada
        const { data: pacientesData, error: pacientesError } = await neonClient
          .from("pacientes")
          .select("id, nome, nutricionista_id, created_at")
          .eq("nutricionista_id", userId)
          .order("nome", { ascending: true })

        if (pacientesError) {
          throw new Error(pacientesError.message)
        }

        const pacientesList: Pick<
          Paciente,
          "id" | "nome" | "nutricionista_id" | "created_at"
        >[] = pacientesData ?? []

        setTotalPacientes(pacientesList.length)

        if (pacientesList.length === 0) {
          setConsultasSemana(0)
          setPacientesSemRetorno([])
          setLastUpdated(new Date())
          return
        }

        const pacienteIds = pacientesList.map((p) => p.id)

        // 2. Buscar consultas vinculadas aos pacientes da nutricionista logada
        const { data: consultasData, error: consultasError } = await neonClient
          .from("consultas")
          .select("id, paciente_id, data_consulta, proximo_retorno, created_at")
          .in("paciente_id", pacienteIds)
          .order("data_consulta", { ascending: false })

        if (consultasError) {
          throw new Error(consultasError.message)
        }

        const consultasList: Pick<
          Consulta,
          "id" | "paciente_id" | "data_consulta" | "proximo_retorno" | "created_at"
        >[] = consultasData ?? []

        // Datas de referência (fuso local)
        const now = new Date()
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const todayStr = toLocalISODate(today)

        // Início (Domingo) e Fim (Sábado) da semana atual
        const startOfWeek = new Date(today)
        startOfWeek.setDate(today.getDate() - today.getDay())
        const endOfWeek = new Date(today)
        endOfWeek.setDate(today.getDate() + (6 - today.getDay()))

        const startOfWeekStr = toLocalISODate(startOfWeek)
        const endOfWeekStr = toLocalISODate(endOfWeek)

        // Card 2: Consultas registradas na semana atual
        const consultasNaSemanaAtual = consultasList.filter((c) => {
          const dataStr = c.data_consulta?.split("T")[0] ?? ""
          return dataStr >= startOfWeekStr && dataStr <= endOfWeekStr
        })

        setConsultasSemana(consultasNaSemanaAtual.length)

        // Card 3: Pacientes cuja última consulta foi há mais de 30 dias e que não possuem próximo retorno agendado
        const consultasPorPaciente = new Map<string, typeof consultasList>()

        for (const consulta of consultasList) {
          const list = consultasPorPaciente.get(consulta.paciente_id) ?? []
          list.push(consulta)
          consultasPorPaciente.set(consulta.paciente_id, list)
        }

        const semRetorno: PacienteSemRetorno[] = []

        for (const paciente of pacientesList) {
          const hist = consultasPorPaciente.get(paciente.id)
          if (!hist || hist.length === 0) {
            continue
          }

          const sorted = [...hist].sort((a, b) =>
            (b.data_consulta ?? "").localeCompare(a.data_consulta ?? "")
          )
          const ultima = sorted[0]
          const ultimaDataStr = ultima.data_consulta?.split("T")[0]
          if (!ultimaDataStr) continue

          const ultimaDate = parseLocalDate(ultimaDataStr)
          const diffMs = today.getTime() - ultimaDate.getTime()
          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

          const possuiProximoRetorno = sorted.some((c) => {
            const retornoStr = c.proximo_retorno?.split("T")[0]
            return Boolean(retornoStr && retornoStr >= todayStr)
          })

          if (diffDays > 30 && !possuiProximoRetorno) {
            semRetorno.push({
              id: paciente.id,
              nome: paciente.nome,
              ultimaConsulta: ultimaDataStr,
              diasSemRetorno: diffDays,
            })
          }
        }

        setPacientesSemRetorno(semRetorno)
        setLastUpdated(new Date())
      } catch (err) {
        console.error("Erro ao carregar dados do dashboard:", err)
        setErrorMessage(
          "Não foi possível carregar os indicadores em tempo real. Tente atualizar novamente."
        )
      } finally {
        setLoadingData(false)
        setRefreshing(false)
      }
    },
    [userId]
  )

  React.useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void fetchDashboardData(false)
    }, 0)

    const intervalId = window.setInterval(() => {
      void fetchDashboardData(true)
    }, 15000)

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void fetchDashboardData(true)
      }
    }

    window.addEventListener("focus", handleVisibilityOrFocus)
    document.addEventListener("visibilitychange", handleVisibilityOrFocus)

    return () => {
      window.clearTimeout(initialLoadTimer)
      window.clearInterval(intervalId)
      window.removeEventListener("focus", handleVisibilityOrFocus)
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus)
    }
  }, [fetchDashboardData])

  const headerActions = (
    <>
      <div className="hidden sm:inline-flex items-center gap-2 rounded-full border-2 border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>
          {lastUpdated
            ? `Tempo real • ${lastUpdated.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : "Sincronizado com o Neon"}
        </span>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => fetchDashboardData(true)}
        disabled={loadingData || refreshing}
        className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-2 h-10 px-4 font-semibold"
      >
        <RefreshCw
          className={`h-4 w-4 ${
            loadingData || refreshing ? "animate-spin text-emerald-600" : ""
          }`}
        />
        Atualizar
      </Button>
    </>
  )

  return (
    <AppLayout
      title={`Olá, ${displayName}`}
      subtitle="Acompanhe os indicadores principais do seu consultório em tempo real."
      actions={headerActions}
    >
      <div className="space-y-8">
        {errorMessage && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Linha Superior: Os 3 Cards Principais com bordas nítidas e espaçamento interno amplo */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Card 1 — Total de pacientes ativos */}
          <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 p-6 pb-4">
              <div className="space-y-2">
                <CardDescription className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Total de pacientes ativos
                </CardDescription>
                <CardTitle className="font-display text-4xl font-extrabold text-slate-900">
                  {loadingData ? (
                    <span className="inline-block h-10 w-16 animate-pulse rounded-lg bg-emerald-100/70" />
                  ) : (
                    totalPacientes
                  )}
                </CardTitle>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                <Users className="h-6 w-6" />
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between border-t-2 border-emerald-100 pt-4 text-xs text-slate-600">
                <span>Cadastrados na sua conta</span>
                <Link
                  to="/pacientes"
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-800"
                >
                  Ver todos
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Card 2 — Consultas da semana */}
          <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 p-6 pb-4">
              <div className="space-y-2">
                <CardDescription className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Consultas da semana
                </CardDescription>
                <CardTitle className="font-display text-4xl font-extrabold text-slate-900">
                  {loadingData ? (
                    <span className="inline-block h-10 w-16 animate-pulse rounded-lg bg-emerald-100/70" />
                  ) : (
                    consultasSemana
                  )}
                </CardTitle>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                <CalendarCheck className="h-6 w-6" />
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between border-t-2 border-emerald-100 pt-4 text-xs text-slate-600">
                <span>Registradas na semana atual</span>
                <span className="font-bold text-emerald-700">Semana atual</span>
              </div>
            </CardContent>
          </Card>

          {/* Card 3 — Atenção clínica • Sem retorno */}
          <Card className="rounded-2xl border-2 border-amber-200 bg-white shadow-md shadow-emerald-950/5">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 p-6 pb-4">
              <div className="space-y-2">
                <CardDescription className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Pacientes sem retorno
                </CardDescription>
                <CardTitle className="font-display text-4xl font-extrabold text-slate-900">
                  {loadingData ? (
                    <span className="inline-block h-10 w-16 animate-pulse rounded-lg bg-amber-100/70" />
                  ) : (
                    pacientesSemRetorno.length
                  )}
                </CardTitle>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-amber-200 bg-amber-50 text-amber-600">
                <Stethoscope className="h-6 w-6" />
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between border-t-2 border-amber-100 pt-4 text-xs text-slate-600">
                <span>Última consulta há +30 dias</span>
                <span
                  className={
                    pacientesSemRetorno.length > 0
                      ? "font-bold text-amber-700"
                      : "font-bold text-emerald-700"
                  }
                >
                  {pacientesSemRetorno.length > 0
                    ? "Atenção clínica"
                    : "Tudo em dia"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card de Atenção Clínica — Lista de Pacientes sem retorno */}
        <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
          <CardHeader className="flex flex-col gap-3 border-b-2 border-emerald-100 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-amber-200 bg-amber-50 text-amber-600">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <CardTitle className="text-lg font-bold text-slate-900">
                    Atenção Clínica — Pacientes sem retorno
                  </CardTitle>
                  <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    +30 dias sem retorno
                  </span>
                </div>
                <CardDescription className="text-xs sm:text-sm text-slate-500 mt-1">
                  Lista de pacientes cuja última consulta foi há mais de 30 dias
                  e que não possuem próximo retorno agendado
                </CardDescription>
              </div>
            </div>

            {!loadingData && (
              <span
                className={`inline-flex items-center self-start sm:self-auto rounded-xl border-2 px-3.5 py-1.5 text-xs font-bold ${
                  pacientesSemRetorno.length > 0
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {pacientesSemRetorno.length}{" "}
                {pacientesSemRetorno.length === 1 ? "paciente" : "pacientes"}
              </span>
            )}
          </CardHeader>

          <CardContent className="p-6">
            {loadingData ? (
              <div className="space-y-3">
                <div className="h-16 w-full animate-pulse rounded-xl bg-emerald-50" />
                <div className="h-16 w-full animate-pulse rounded-xl bg-emerald-50" />
              </div>
            ) : pacientesSemRetorno.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-200 bg-white text-emerald-600 mb-3 shadow-2xs">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-900">
                  Nenhum paciente sem retorno no momento
                </p>
                <p className="text-xs text-slate-600 mt-1 max-w-md">
                  Todos os seus pacientes estão com consultas em dia ou já
                  possuem próximo retorno agendado.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {pacientesSemRetorno.map((paciente) => {
                  const initials = paciente.nome
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase())
                    .join("")

                  return (
                    <li key={paciente.id}>
                      <Link
                        to={`/pacientes/${paciente.id}`}
                        className="group flex flex-col gap-3 rounded-xl border-2 border-emerald-100 bg-emerald-50/20 p-4 transition-all hover:border-emerald-300 hover:bg-emerald-50/70 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-100 font-display text-xs font-bold text-emerald-800">
                            {initials || "P"}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                              {paciente.nome}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Última consulta realizada em{" "}
                              <span className="font-semibold text-slate-700">
                                {formatDateBR(paciente.ultimaConsulta)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <span className="inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                            Há {paciente.diasSemRetorno} dias
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            Abrir perfil
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
