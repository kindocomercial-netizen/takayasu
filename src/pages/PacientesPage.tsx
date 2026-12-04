import * as React from "react"
import { Link, useLocation } from "react-router-dom"
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  Users,
} from "lucide-react"
import { AppLayout } from "@/components/AppLayout"
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/AuthContext"
import { neonClient, type Consulta, type Paciente } from "@/lib/neon"

function formatDateBR(isoDate?: string | null): string {
  if (!isoDate) return "Sem consultas registradas"
  const datePart = isoDate.split("T")[0]
  const [y, m, d] = datePart.split("-")
  if (!y || !m || !d) return isoDate
  return `${d}/${m}/${y}`
}

function formatObjetivo(paciente: Paciente): string {
  const lista = (paciente.objetivos ?? []).filter(Boolean)
  const textoLivre = paciente.objetivo_texto?.trim()

  if (lista.length > 0 && textoLivre) {
    return `${lista.join(", ")} • ${textoLivre}`
  }
  if (lista.length > 0) {
    return lista.join(", ")
  }
  if (textoLivre) {
    return textoLivre
  }
  return "Objetivo não informado"
}

export function PacientesPage() {
  const { user } = useAuth()
  const location = useLocation()
  const [pacientes, setPacientes] = React.useState<Paciente[]>([])
  const [ultimaConsultaPorPaciente, setUltimaConsultaPorPaciente] =
    React.useState<Record<string, string>>({})
  const [busca, setBusca] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [pacienteToDelete, setPacienteToDelete] =
    React.useState<Paciente | null>(null)
  const [deleting, setDeleting] = React.useState(false)
  const [deleteError, setDeleteError] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(() => {
    const deletedName = (
      location.state as { deletedPatientName?: string } | null
    )?.deletedPatientName
    return deletedName
      ? `Paciente "${deletedName}" apagado com sucesso.`
      : null
  })

  React.useEffect(() => {
    async function loadPacientes() {
      if (!user?.id) return
      setLoading(true)
      setError(null)
      try {
        const { data: pacientesData, error: pacientesError } = await neonClient
          .from("pacientes")
          .select("*")
          .eq("nutricionista_id", user.id)
          .order("nome", { ascending: true })

        if (pacientesError) {
          throw new Error(pacientesError.message)
        }

        const listaPacientes = pacientesData ?? []
        setPacientes(listaPacientes)

        if (listaPacientes.length > 0) {
          const ids = listaPacientes.map((p) => p.id)
          const { data: consultasData, error: consultasError } =
            await neonClient
              .from("consultas")
              .select("id, paciente_id, data_consulta")
              .in("paciente_id", ids)
              .order("data_consulta", { ascending: false })

          if (consultasError) {
            throw new Error(consultasError.message)
          }

          const mapaUltima: Record<string, string> = {}
          for (const c of (consultasData ?? []) as Pick<
            Consulta,
            "id" | "paciente_id" | "data_consulta"
          >[]) {
            if (!mapaUltima[c.paciente_id] && c.data_consulta) {
              mapaUltima[c.paciente_id] = c.data_consulta
            }
          }
          setUltimaConsultaPorPaciente(mapaUltima)
        } else {
          setUltimaConsultaPorPaciente({})
        }
      } catch (err) {
        console.error("Erro ao carregar pacientes:", err)
        setError("Não foi possível carregar a lista de pacientes.")
      } finally {
        setLoading(false)
      }
    }
    loadPacientes()
  }, [user?.id])

  const handleConfirmDelete = async () => {
    if (!pacienteToDelete || !user?.id) return
    setDeleting(true)
    setDeleteError(null)

    try {
      const { error: delError } = await neonClient
        .from("pacientes")
        .delete()
        .eq("id", pacienteToDelete.id)
        .eq("nutricionista_id", user.id)

      if (delError) {
        throw new Error(delError.message)
      }

      const deletedName = pacienteToDelete.nome
      setPacientes((prev) => prev.filter((p) => p.id !== pacienteToDelete.id))
      setUltimaConsultaPorPaciente((prev) => {
        const next = { ...prev }
        delete next[pacienteToDelete.id]
        return next
      })
      setPacienteToDelete(null)
      setSuccessMsg(`Paciente "${deletedName}" apagado com sucesso.`)
    } catch (err) {
      console.error("Erro ao apagar paciente:", err)
      setDeleteError(
        "Não foi possível apagar o paciente. Tente novamente em instantes."
      )
    } finally {
      setDeleting(false)
    }
  }

  const filtrados = pacientes.filter((p) =>
    p.nome.toLowerCase().includes(busca.trim().toLowerCase())
  )

  const headerActions = (
    <Button
      asChild
      className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 h-11 px-5 font-semibold"
    >
      <Link to="/pacientes/novo">
        <Plus className="h-4 w-4" />
        Novo Paciente
      </Link>
    </Button>
  )

  return (
    <AppLayout
      title="Pacientes"
      subtitle="Gerencie os prontuários e acompanhe os objetivos dos seus pacientes."
      actions={headerActions}
    >
      <div className="space-y-6">
        {successMsg && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-900 shadow-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Barra de Busca no Topo da Listagem */}
        <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
          <CardContent className="p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                <Input
                  placeholder="Buscar paciente por nome..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="pl-11 h-11 rounded-xl border-2 border-emerald-200 bg-emerald-50/20 focus-visible:bg-white"
                />
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 text-xs font-semibold text-slate-600 shrink-0">
                <span className="rounded-xl border-2 border-emerald-200 bg-emerald-50 px-3.5 py-2 text-emerald-800">
                  {pacientes.length}{" "}
                  {pacientes.length === 1
                    ? "paciente cadastrado"
                    : "pacientes cadastrados"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Pacientes */}
        <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
          <CardHeader className="border-b-2 border-emerald-100 p-6">
            <CardTitle className="text-lg font-bold text-slate-900">
              Pacientes Cadastrados
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Clique em qualquer paciente para abrir o perfil, editar dados ou
              gerenciar o cadastro.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            {loading ? (
              <div className="space-y-3">
                <div className="h-20 animate-pulse rounded-xl bg-emerald-50" />
                <div className="h-20 animate-pulse rounded-xl bg-emerald-50" />
                <div className="h-20 animate-pulse rounded-xl bg-emerald-50" />
              </div>
            ) : pacientes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-emerald-200 bg-white text-emerald-600 mb-4 shadow-2xs">
                  <Users className="h-7 w-7" />
                </div>
                <p className="text-base font-bold text-slate-900">
                  Nenhum paciente cadastrado ainda
                </p>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-md mb-5">
                  Cadastre seu primeiro paciente para acompanhar consultas,
                  medidas e planos alimentares.
                </p>
                <Button asChild className="rounded-xl gap-2">
                  <Link to="/pacientes/novo">
                    <Plus className="h-4 w-4" />
                    Novo Paciente
                  </Link>
                </Button>
              </div>
            ) : filtrados.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-8 text-center">
                <p className="text-sm font-bold text-slate-800">
                  Nenhum paciente encontrado para &ldquo;{busca}&rdquo;
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Verifique a grafia ou limpe o campo de busca acima.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filtrados.map((paciente) => {
                  const initials = paciente.nome
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase())
                    .join("")
                  const ultimaData = ultimaConsultaPorPaciente[paciente.id]

                  return (
                    <li
                      key={paciente.id}
                      className="group flex flex-col gap-4 rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-4 transition-all hover:border-emerald-300 hover:bg-emerald-50/60 hover:shadow-sm lg:flex-row lg:items-center lg:justify-between"
                    >
                      <Link
                        to={`/pacientes/${paciente.id}`}
                        className="flex flex-1 items-start sm:items-center gap-4 min-w-0"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-100 font-display text-sm font-bold text-emerald-800">
                          {initials || "P"}
                        </div>
                        <div className="min-w-0 space-y-1.5">
                          <p className="truncate text-base font-bold text-slate-900 group-hover:text-emerald-700">
                            {paciente.nome}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                              <Target className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate max-w-md">
                                {formatObjetivo(paciente)}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-slate-500">
                              <Calendar className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span>
                                Última consulta:{" "}
                                <strong className="font-semibold text-slate-700">
                                  {formatDateBR(ultimaData)}
                                </strong>
                              </span>
                            </span>
                          </div>
                        </div>
                      </Link>

                      <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                        <Link
                          to={`/pacientes/${paciente.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors"
                        >
                          Ver perfil
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>

                        <Link
                          to={`/pacientes/${paciente.id}?editar=1`}
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                          title={`Editar ${paciente.nome}`}
                        >
                          <Pencil className="h-3.5 w-3.5 text-emerald-600" />
                          Editar
                        </Link>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null)
                            setPacienteToDelete(paciente)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors cursor-pointer"
                          title={`Apagar ${paciente.nome}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Apagar
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal de confirmação para apagar paciente */}
      <ConfirmDeleteModal
        open={Boolean(pacienteToDelete)}
        title="Apagar paciente?"
        description={`Tem certeza que deseja apagar "${pacienteToDelete?.nome ?? ""}"? Todos os dados cadastrais, histórico de consultas e planos alimentares deste paciente serão removidos permanentemente.`}
        confirmLabel="Sim, apagar paciente"
        loading={deleting}
        errorMsg={deleteError}
        onClose={() => {
          if (!deleting) {
            setPacienteToDelete(null)
            setDeleteError(null)
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  )
}
