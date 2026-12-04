import * as React from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Stethoscope,
  Trash2,
  User,
  UtensilsCrossed,
} from "lucide-react"
import { AppLayout } from "@/components/AppLayout"
import { BodyMeasurementsMap } from "@/components/BodyMeasurementsMap"
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal"
import { GerarPlanoModal } from "@/components/GerarPlanoModal"
import { NovaConsultaModal } from "@/components/NovaConsultaModal"
import { PacienteFormTabs } from "@/components/PacienteFormTabs"
import { PlanoAlimentarView } from "@/components/PlanoAlimentarView"
import { WeightEvolutionChart } from "@/components/WeightEvolutionChart"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import {
  neonClient,
  type Consulta,
  type Paciente,
  type PlanoAlimentar,
} from "@/lib/neon"
import {
  buildPacienteDbPayload,
  calcularIdade,
  calcularIMC,
  createEmptyPacienteForm,
  formatDateBR,
  formatDateTimeBR,
  pacienteToFormValues,
  type PacienteFormValues,
  type PacienteTabId,
} from "@/lib/pacienteForm"

function sortConsultasDesc(list: Consulta[]): Consulta[] {
  return [...list].sort((a, b) => {
    const cmpDate = (b.data_consulta ?? "").localeCompare(a.data_consulta ?? "")
    if (cmpDate !== 0) return cmpDate
    return (b.created_at ?? "").localeCompare(a.created_at ?? "")
  })
}

function formatMetric(value?: number | null, suffix = ""): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "—"
  }
  const formatted = Number(value).toFixed(1).replace(".", ",")
  return suffix ? `${formatted} ${suffix}` : formatted
}

export function PacientePerfilPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { user, nutricionista } = useAuth()

  const [paciente, setPaciente] = React.useState<Paciente | null>(null)
  const [formValues, setFormValues] = React.useState<PacienteFormValues>(
    createEmptyPacienteForm
  )
  const [activeDataTab, setActiveDataTab] =
    React.useState<PacienteTabId>("pessoal")

  const [consultas, setConsultas] = React.useState<Consulta[]>([])
  const [planos, setPlanos] = React.useState<PlanoAlimentar[]>([])
  const [expandedPlanoId, setExpandedPlanoId] = React.useState<string | null>(
    null
  )

  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Feedback da Seção 1 (Dados do Paciente)
  const [savingPaciente, setSavingPaciente] = React.useState(false)
  const [savePacienteSuccess, setSavePacienteSuccess] = React.useState<
    string | null
  >(null)
  const [savePacienteError, setSavePacienteError] = React.useState<
    string | null
  >(null)

  // Modal e feedback da Seção 2 (Consultas)
  const [hoveredConsultaId, setHoveredConsultaId] = React.useState<
    string | null
  >(null)
  const [consultaModalOpen, setConsultaModalOpen] = React.useState(false)
  const [editingConsulta, setEditingConsulta] = React.useState<Consulta | null>(
    null
  )
  const [consultaSuccessMsg, setConsultaSuccessMsg] = React.useState<
    string | null
  >(null)

  // Exclusão de paciente
  const [deletePacienteModalOpen, setDeletePacienteModalOpen] =
    React.useState(false)
  const [deletingPaciente, setDeletingPaciente] = React.useState(false)
  const [deletePacienteError, setDeletePacienteError] = React.useState<
    string | null
  >(null)

  // Exclusão de consulta
  const [consultaToDelete, setConsultaToDelete] =
    React.useState<Consulta | null>(null)
  const [deletingConsulta, setDeletingConsulta] = React.useState(false)
  const [deleteConsultaError, setDeleteConsultaError] = React.useState<
    string | null
  >(null)

  // Modal e feedback da Seção 3 (Planos Alimentares)
  const [gerarPlanoModalOpen, setGerarPlanoModalOpen] = React.useState(false)
  const [planoSuccessMsg, setPlanoSuccessMsg] = React.useState<string | null>(
    null
  )
  const [planoToDelete, setPlanoToDelete] =
    React.useState<PlanoAlimentar | null>(null)
  const [deletingPlano, setDeletingPlano] = React.useState(false)
  const [deletePlanoError, setDeletePlanoError] = React.useState<string | null>(
    null
  )

  // Banner pós-cadastro
  const [showCreatedBanner, setShowCreatedBanner] = React.useState<boolean>(
    Boolean(
      (location.state as { createdSuccess?: boolean } | null)?.createdSuccess
    )
  )

  const userId = user?.id

  const loadPerfil = React.useCallback(
    async (isBackground = false) => {
      if (!userId || !id) return
      if (!isBackground) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null)

      try {
        const { data: pacienteData, error: pacienteError } = await neonClient
          .from("pacientes")
          .select("*")
          .eq("id", id)
          .eq("nutricionista_id", userId)
          .maybeSingle()

        if (pacienteError) {
          throw new Error(pacienteError.message)
        }

        setPaciente(pacienteData ?? null)

        if (!isBackground && pacienteData) {
          setFormValues(pacienteToFormValues(pacienteData))
        }

        if (pacienteData) {
          const [consultasRes, planosRes] = await Promise.all([
            neonClient
              .from("consultas")
              .select("*")
              .eq("paciente_id", pacienteData.id)
              .order("data_consulta", { ascending: false })
              .order("created_at", { ascending: false }),
            neonClient
              .from("planos_alimentares")
              .select("*")
              .eq("paciente_id", pacienteData.id)
              .order("created_at", { ascending: false }),
          ])

          if (consultasRes.error) {
            throw new Error(consultasRes.error.message)
          }
          if (planosRes.error) {
            throw new Error(planosRes.error.message)
          }

          setConsultas(sortConsultasDesc(consultasRes.data ?? []))
          setPlanos(planosRes.data ?? [])
        } else {
          setConsultas([])
          setPlanos([])
        }
      } catch (err) {
        console.error("Erro ao carregar perfil do paciente:", err)
        setError(
          "Não foi possível carregar os dados do paciente. Tente recarregar a página."
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [id, userId]
  )

  React.useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void loadPerfil(false)
    }, 0)

    return () => {
      window.clearTimeout(initialLoadTimer)
    }
  }, [loadPerfil])

  // Sincronização automática de consultas e planos quando a janela retorna ao foco
  React.useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void loadPerfil(true)
      }
    }

    window.addEventListener("focus", handleVisibilityOrFocus)
    document.addEventListener("visibilitychange", handleVisibilityOrFocus)
    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus)
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus)
    }
  }, [loadPerfil])

  const handleSavePaciente = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paciente || !userId) return

    setSavePacienteError(null)
    setSavePacienteSuccess(null)

    const cleanNome = formValues.nome.trim()
    if (!cleanNome) {
      setActiveDataTab("pessoal")
      setSavePacienteError("O campo Nome completo é obrigatório.")
      return
    }

    setSavingPaciente(true)
    try {
      const payload = buildPacienteDbPayload(formValues)

      const { data: updated, error: updateError } = await neonClient
        .from("pacientes")
        .update(payload)
        .eq("id", paciente.id)
        .eq("nutricionista_id", userId)
        .select("*")
        .single()

      if (updateError || !updated) {
        throw new Error(
          updateError?.message || "Erro ao salvar alterações do paciente."
        )
      }

      setPaciente(updated)
      setFormValues(pacienteToFormValues(updated))
      setSavePacienteSuccess("Alterações salvas com sucesso!")

      window.setTimeout(() => {
        setSavePacienteSuccess((current) =>
          current === "Alterações salvas com sucesso!" ? null : current
        )
      }, 5000)
    } catch (err) {
      console.error("Erro ao atualizar dados do paciente:", err)
      setSavePacienteError(
        "Não foi possível salvar as alterações no banco de dados. Tente novamente."
      )
    } finally {
      setSavingPaciente(false)
    }
  }

  const handleConsultaSaved = (consultaSalva: Consulta, isEdit: boolean) => {
    setConsultaModalOpen(false)
    setEditingConsulta(null)
    setConsultas((prev) => {
      const filtered = isEdit
        ? prev.filter((c) => c.id !== consultaSalva.id)
        : prev
      return sortConsultasDesc([consultaSalva, ...filtered])
    })

    const msg = isEdit
      ? "Consulta atualizada com sucesso!"
      : "Consulta registrada com sucesso!"
    setConsultaSuccessMsg(msg)

    // Rebusca do Neon em segundo plano para garantir sincronização total
    void loadPerfil(true)

    window.setTimeout(() => {
      setConsultaSuccessMsg((current) => (current === msg ? null : current))
    }, 5000)
  }

  const handleConfirmDeletePaciente = async () => {
    if (!paciente || !userId) return
    setDeletingPaciente(true)
    setDeletePacienteError(null)
    try {
      const { error: delError } = await neonClient
        .from("pacientes")
        .delete()
        .eq("id", paciente.id)
        .eq("nutricionista_id", userId)

      if (delError) {
        throw new Error(delError.message)
      }

      navigate("/pacientes", {
        replace: true,
        state: { deletedPatientName: paciente.nome },
      })
    } catch (err) {
      console.error("Erro ao apagar paciente:", err)
      setDeletePacienteError(
        "Não foi possível apagar o paciente. Tente novamente."
      )
      setDeletingPaciente(false)
    }
  }

  const handleConfirmDeleteConsulta = async () => {
    if (!consultaToDelete || !paciente) return
    setDeletingConsulta(true)
    setDeleteConsultaError(null)
    try {
      const { error: delError } = await neonClient
        .from("consultas")
        .delete()
        .eq("id", consultaToDelete.id)
        .eq("paciente_id", paciente.id)

      if (delError) {
        throw new Error(delError.message)
      }

      const removedId = consultaToDelete.id
      setConsultas((prev) => prev.filter((c) => c.id !== removedId))
      setConsultaToDelete(null)
      setConsultaSuccessMsg("Consulta apagada com sucesso!")

      void loadPerfil(true)

      window.setTimeout(() => {
        setConsultaSuccessMsg((current) =>
          current === "Consulta apagada com sucesso!" ? null : current
        )
      }, 5000)
    } catch (err) {
      console.error("Erro ao apagar consulta:", err)
      setDeleteConsultaError(
        "Não foi possível apagar a consulta. Tente novamente."
      )
    } finally {
      setDeletingConsulta(false)
    }
  }

  const handlePlanoSaved = (novoPlano: PlanoAlimentar) => {
    setGerarPlanoModalOpen(false)
    setPlanos((prev) => [novoPlano, ...prev])
    setExpandedPlanoId(novoPlano.id)
    setPlanoSuccessMsg("Plano alimentar gerado e salvo com sucesso!")

    void loadPerfil(true)

    window.setTimeout(() => {
      setPlanoSuccessMsg((current) =>
        current === "Plano alimentar gerado e salvo com sucesso!"
          ? null
          : current
      )
    }, 5000)
  }

  const handleConfirmDeletePlano = async () => {
    if (!planoToDelete || !paciente) return
    setDeletingPlano(true)
    setDeletePlanoError(null)
    try {
      const { error: delError } = await neonClient
        .from("planos_alimentares")
        .delete()
        .eq("id", planoToDelete.id)
        .eq("paciente_id", paciente.id)

      if (delError) {
        throw new Error(delError.message)
      }

      const removedId = planoToDelete.id
      setPlanos((prev) => prev.filter((p) => p.id !== removedId))
      if (expandedPlanoId === removedId) {
        setExpandedPlanoId(null)
      }
      setPlanoToDelete(null)
      setPlanoSuccessMsg("Plano alimentar apagado com sucesso.")

      void loadPerfil(true)
    } catch (err) {
      console.error("Erro ao apagar plano alimentar:", err)
      setDeletePlanoError(
        "Não foi possível apagar o plano alimentar. Tente novamente."
      )
    } finally {
      setDeletingPlano(false)
    }
  }

  const focusEditarPaciente = React.useCallback(() => {
    setActiveDataTab("pessoal")
    const el = document.getElementById("secao-dados")
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    window.setTimeout(() => {
      document.getElementById("perfil_nome")?.focus()
    }, 250)
  }, [])

  // Se veio da listagem clicando em "Editar" (?editar=1), foca diretamente o formulário de edição
  React.useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get("editar") === "1" && !loading && paciente) {
      const timer = window.setTimeout(() => {
        focusEditarPaciente()
      }, 100)
      return () => window.clearTimeout(timer)
    }
  }, [location.search, loading, paciente, focusEditarPaciente])

  const idade = calcularIdade(paciente?.data_nascimento)
  const pesoMaisRecente = React.useMemo(() => {
    const comPeso = consultas.find(
      (c) => c.peso !== null && c.peso !== undefined
    )
    if (comPeso?.peso !== null && comPeso?.peso !== undefined) {
      return Number(comPeso.peso)
    }
    return paciente?.peso_inicial ?? null
  }, [consultas, paciente?.peso_inicial])

  const imcAtual = calcularIMC(pesoMaisRecente, paciente?.altura)

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      {paciente && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={focusEditarPaciente}
            className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-1.5 h-10 px-3.5 font-semibold"
          >
            <Pencil className="h-4 w-4" />
            <span>Editar</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setDeletePacienteError(null)
              setDeletePacienteModalOpen(true)
            }}
            className="rounded-xl border-2 border-red-200 bg-white text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 gap-1.5 h-10 px-3.5 font-semibold"
          >
            <Trash2 className="h-4 w-4" />
            <span>Apagar</span>
          </Button>
        </>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => loadPerfil(true)}
        disabled={loading || refreshing}
        className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-2 h-10 px-3.5 font-semibold"
      >
        <RefreshCw
          className={`h-4 w-4 ${refreshing ? "animate-spin text-emerald-600" : ""}`}
        />
        <span className="hidden sm:inline">Atualizar</span>
      </Button>
      <Button
        asChild
        variant="outline"
        size="sm"
        className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-2 h-10 px-4 font-semibold"
      >
        <Link to="/pacientes">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>
      </Button>
    </div>
  )

  const subtitleText = paciente
    ? [
        idade !== null ? `${idade} ${idade === 1 ? "ano" : "anos"}` : null,
        pesoMaisRecente !== null
          ? `Peso: ${formatMetric(pesoMaisRecente, "kg")}`
          : null,
        imcAtual ? `IMC: ${imcAtual.valor} kg/m²` : null,
      ]
        .filter(Boolean)
        .join(" • ") || "Prontuário completo sincronizado em tempo real com o Neon."
    : "Prontuário completo sincronizado em tempo real com o Neon."

  return (
    <AppLayout
      title={paciente?.nome || "Perfil do Paciente"}
      subtitle={subtitleText}
      actions={headerActions}
    >
      <div className="space-y-8">
        {showCreatedBanner && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-900 shadow-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>Paciente cadastrado com sucesso!</span>
            </div>
            <button
              type="button"
              onClick={() => setShowCreatedBanner(false)}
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

        {loading ? (
          <div className="space-y-6">
            <div className="h-16 animate-pulse rounded-2xl bg-emerald-50" />
            <div className="h-72 animate-pulse rounded-2xl bg-emerald-50" />
            <div className="h-72 animate-pulse rounded-2xl bg-emerald-50" />
          </div>
        ) : !paciente ? (
          !error && (
            <Card className="rounded-2xl border-2 border-emerald-200 bg-white">
              <CardContent className="p-10 text-center space-y-2">
                <p className="font-bold text-slate-900">
                  Paciente não encontrado
                </p>
                <p className="text-xs text-slate-500">
                  Verifique se o paciente pertence à sua conta.
                </p>
              </CardContent>
            </Card>
          )
        ) : (
          <>
            {/* Barra de Acesso Rápido às 3 Seções da Página */}
            <nav
              aria-label="Seções do perfil do paciente"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 rounded-2xl border-2 border-emerald-200 bg-white p-2.5 shadow-sm"
            >
              <button
                type="button"
                onClick={() => scrollToSection("secao-dados")}
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
              >
                <User className="h-4 w-4 shrink-0" />
                <span>1. Dados do Paciente</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("secao-consultas")}
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
              >
                <Stethoscope className="h-4 w-4 shrink-0" />
                <span>2. Consultas ({consultas.length})</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("secao-planos")}
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
              >
                <UtensilsCrossed className="h-4 w-4 shrink-0" />
                <span>3. Planos Alimentares ({planos.length})</span>
              </button>
            </nav>

            {/* ============================================================
                SEÇÃO 1 — DADOS DO PACIENTE (Editável nas 3 abas)
               ============================================================ */}
            <section id="secao-dados" className="scroll-mt-28">
              <form onSubmit={handleSavePaciente} noValidate>
                <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
                  <CardHeader className="flex flex-col gap-4 border-b-2 border-emerald-100 p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                        <User className="h-6 w-6" />
                      </div>
                      <div>
                        <CardTitle className="text-lg sm:text-xl font-bold text-slate-900">
                          Dados do Paciente
                        </CardTitle>
                        <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                          Visualize e edite diretamente os dados cadastrais nas
                          abas Pessoal, Clínico e Hábitos.
                        </CardDescription>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={savingPaciente}
                      className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 h-11 px-5 font-bold shrink-0"
                    >
                      {savingPaciente ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Salvar alterações
                        </>
                      )}
                    </Button>
                  </CardHeader>

                  <CardContent className="p-6 space-y-6">
                    {savePacienteError && (
                      <div className="flex items-center gap-3 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <span>{savePacienteError}</span>
                      </div>
                    )}

                    {savePacienteSuccess && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900 shadow-2xs">
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          <span>{savePacienteSuccess}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSavePacienteSuccess(null)}
                          className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Fechar
                        </button>
                      </div>
                    )}

                    <PacienteFormTabs
                      values={formValues}
                      onChange={setFormValues}
                      activeTab={activeDataTab}
                      onTabChange={setActiveDataTab}
                      showTreatmentStartDate={false}
                      idPrefix="perfil"
                    />

                    {/* Rodapé da Seção 1: Apagar paciente + Salvar alterações */}
                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between border-t-2 border-emerald-100 pt-5">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setDeletePacienteError(null)
                          setDeletePacienteModalOpen(true)
                        }}
                        className="rounded-xl border-2 border-red-200 bg-white text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 gap-2 font-bold"
                      >
                        <Trash2 className="h-4 w-4" />
                        Apagar paciente
                      </Button>

                      <Button
                        type="submit"
                        disabled={savingPaciente}
                        className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 px-6 font-bold"
                      >
                        {savingPaciente ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Salvando alterações...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4" />
                            Salvar alterações
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </section>

            {/* ============================================================
                SEÇÃO 2 — CONSULTAS (Gráfico sempre visível + Lista + Modal)
               ============================================================ */}
            <section id="secao-consultas" className="scroll-mt-28">
              <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
                <CardHeader className="flex flex-col gap-4 border-b-2 border-emerald-100 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                      <Stethoscope className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CardTitle className="text-lg sm:text-xl font-bold text-slate-900">
                          Consultas
                        </CardTitle>
                        <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          {consultas.length}{" "}
                          {consultas.length === 1
                            ? "registrada"
                            : "registradas"}
                        </span>
                      </div>
                      <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Acompanhe a evolução de peso e o histórico completo de
                        atendimentos.
                      </CardDescription>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={() => {
                      setEditingConsulta(null)
                      setConsultaModalOpen(true)
                    }}
                    className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 h-11 px-5 font-bold shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Nova Consulta
                  </Button>
                </CardHeader>

                <CardContent className="p-6 space-y-6">
                  {consultaSuccessMsg && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900 shadow-2xs">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        <span>{consultaSuccessMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConsultaSuccessMsg(null)}
                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Fechar
                      </button>
                    </div>
                  )}

                  {/* Gráfico de evolução de peso e medidas — sincronizado em hover com a Ficha Corporal */}
                  <WeightEvolutionChart
                    consultas={consultas}
                    hoveredConsultaId={hoveredConsultaId}
                    onHoverConsulta={setHoveredConsultaId}
                  />

                  {/* Ficha Corporal Anatômica Dinâmica — muda ao passar o mouse sobre as datas */}
                  <BodyMeasurementsMap
                    paciente={paciente}
                    consultas={consultas}
                    hoveredConsultaId={hoveredConsultaId}
                    onHoverConsulta={setHoveredConsultaId}
                  />

                  {/* Lista cronológica decrescente de consultas */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        Histórico de Consultas
                      </h3>
                      <span className="text-xs font-medium text-slate-500">
                        Mais recente primeiro
                      </span>
                    </div>

                    {consultas.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-8 text-center">
                        <p className="text-sm font-bold text-slate-900">
                          Nenhuma consulta registrada ainda
                        </p>
                        <p className="text-xs text-slate-500 mt-1 mb-4 max-w-md">
                          Registre a primeira consulta para acompanhar peso,
                          medidas corporais, observações e próximo retorno.
                        </p>
                        <Button
                          type="button"
                          onClick={() => {
                            setEditingConsulta(null)
                            setConsultaModalOpen(true)
                          }}
                          className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 gap-2 font-bold"
                        >
                          <Plus className="h-4 w-4" />
                          Nova Consulta
                        </Button>
                      </div>
                    ) : (
                      <ul className="space-y-3.5">
                        {consultas.map((consulta, index) => (
                          <li
                            key={consulta.id}
                            className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/40"
                          >
                            {/* Linha superior: Data + Próximo retorno */}
                            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pb-3.5 border-b border-emerald-100">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 shadow-2xs">
                                  <Calendar className="h-4 w-4 text-emerald-600" />
                                  {formatDateBR(consulta.data_consulta)}
                                </span>
                                {index === 0 && (
                                  <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                                    Mais recente
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                                  <CalendarClock className="h-4 w-4 text-emerald-600 shrink-0" />
                                  <span>Próximo retorno:</span>
                                  <strong
                                    className={
                                      consulta.proximo_retorno
                                        ? "font-bold text-emerald-800"
                                        : "font-medium text-slate-400"
                                    }
                                  >
                                    {consulta.proximo_retorno
                                      ? formatDateBR(consulta.proximo_retorno)
                                      : "Não agendado"}
                                  </strong>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingConsulta(consulta)
                                      setConsultaModalOpen(true)
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 transition-colors cursor-pointer"
                                    title="Editar consulta"
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-emerald-600" />
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteConsultaError(null)
                                      setConsultaToDelete(consulta)
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors cursor-pointer"
                                    title="Apagar consulta"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Apagar
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Grid de Medidas */}
                            <div className="grid grid-cols-2 gap-3 pt-3.5 sm:grid-cols-4">
                              <div className="rounded-xl border border-emerald-100 bg-white p-3">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                                  Peso
                                </span>
                                <span className="text-sm sm:text-base font-extrabold text-emerald-900 mt-0.5 block">
                                  {formatMetric(consulta.peso, "kg")}
                                </span>
                              </div>

                              <div className="rounded-xl border border-emerald-100 bg-white p-3">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                                  Cintura
                                </span>
                                <span className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 block">
                                  {formatMetric(consulta.cintura, "cm")}
                                </span>
                              </div>

                              <div className="rounded-xl border border-emerald-100 bg-white p-3">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                                  Quadril
                                </span>
                                <span className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 block">
                                  {formatMetric(consulta.quadril, "cm")}
                                </span>
                              </div>

                              <div className="rounded-xl border border-emerald-100 bg-white p-3">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                                  % de Gordura
                                </span>
                                <span className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 block">
                                  {consulta.percentual_gordura !== null &&
                                  consulta.percentual_gordura !== undefined
                                    ? `${Number(consulta.percentual_gordura)
                                        .toFixed(1)
                                        .replace(".", ",")}%`
                                    : "—"}
                                </span>
                              </div>
                            </div>

                            {/* Observações da consulta */}
                            <div className="mt-3.5 rounded-xl border border-emerald-100 bg-white p-3.5">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                                Observações
                              </span>
                              <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {consulta.observacoes?.trim() ||
                                  "Sem observações registradas nesta consulta."}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* ============================================================
                SEÇÃO 3 — PLANOS ALIMENTARES
               ============================================================ */}
            <section id="secao-planos" className="scroll-mt-28">
              <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
                <CardHeader className="flex flex-col gap-4 border-b-2 border-emerald-100 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                      <UtensilsCrossed className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CardTitle className="text-lg sm:text-xl font-bold text-slate-900">
                          Planos Alimentares
                        </CardTitle>
                        <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          {planos.length}{" "}
                          {planos.length === 1 ? "plano" : "planos"}
                        </span>
                      </div>
                      <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Histórico de planos alimentares gerados para este
                        paciente em ordem cronológica decrescente.
                      </CardDescription>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={() => setGerarPlanoModalOpen(true)}
                    className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 h-11 px-5 font-bold shrink-0 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <Sparkles className="h-4 w-4" />
                    Gerar Plano Alimentar
                  </Button>
                </CardHeader>

                <CardContent className="p-6 space-y-5">
                  {planoSuccessMsg && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900 shadow-2xs">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        <span>{planoSuccessMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPlanoSuccessMsg(null)}
                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Fechar
                      </button>
                    </div>
                  )}

                  {planos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-10 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-emerald-200 bg-white text-emerald-600 mb-4 shadow-2xs">
                        <FileText className="h-7 w-7" />
                      </div>
                      <p className="text-base font-bold text-slate-900">
                        Nenhum plano alimentar gerado ainda
                      </p>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-5 max-w-md">
                        Gere um plano alimentar personalizado com cálculo
                        automático de TMB/GET, tabela TACO, medidas caseiras e
                        lista de substituições.
                      </p>
                      <Button
                        type="button"
                        onClick={() => setGerarPlanoModalOpen(true)}
                        className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 gap-2 font-bold"
                      >
                        <Sparkles className="h-4 w-4" />
                        Gerar Plano Alimentar
                      </Button>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {planos.map((plano, idx) => {
                        const isExpanded = expandedPlanoId === plano.id
                        const titulo =
                          typeof plano.conteudo?.titulo === "string" &&
                          plano.conteudo.titulo.trim()
                            ? plano.conteudo.titulo
                            : `Plano Alimentar #${planos.length - idx}`

                        return (
                          <li
                            key={plano.id}
                            className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 overflow-hidden transition-colors hover:border-emerald-200"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPlanoId((prev) =>
                                  prev === plano.id ? null : plano.id
                                )
                              }
                              aria-expanded={isExpanded}
                              className="flex w-full items-center justify-between gap-4 p-4 sm:p-5 text-left hover:bg-emerald-50/60 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-700">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm sm:text-base font-bold text-slate-900">
                                    {titulo}
                                  </p>
                                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>
                                      Gerado em{" "}
                                      <strong className="font-semibold text-slate-700">
                                        {formatDateTimeBR(plano.created_at)}
                                      </strong>
                                    </span>
                                  </p>
                                </div>
                              </div>

                              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shrink-0">
                                {isExpanded ? (
                                  <>
                                    Ocultar
                                    <ChevronUp className="h-4 w-4" />
                                  </>
                                ) : (
                                  <>
                                    Ver plano
                                    <ChevronDown className="h-4 w-4" />
                                  </>
                                )}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="border-t-2 border-emerald-100 bg-emerald-50/30 p-5">
                                <PlanoAlimentarView
                                  plano={plano}
                                  paciente={paciente}
                                  nutricionistaNome={
                                    nutricionista?.nome ||
                                    user?.name ||
                                    "Nutricionista"
                                  }
                                  onRequestDelete={(p) => {
                                    setDeletePlanoError(null)
                                    setPlanoToDelete(p)
                                  }}
                                />
                              </div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </section>

            {/* Modal de Nova / Editar Consulta */}
            <NovaConsultaModal
              open={consultaModalOpen}
              pacienteId={paciente.id}
              pacienteNome={paciente.nome}
              consulta={editingConsulta}
              onClose={() => {
                setConsultaModalOpen(false)
                setEditingConsulta(null)
              }}
              onSaved={handleConsultaSaved}
            />

            {/* Modal de confirmação para apagar paciente */}
            <ConfirmDeleteModal
              open={deletePacienteModalOpen}
              title="Apagar paciente?"
              description={`Tem certeza que deseja apagar "${paciente.nome}"? Todos os dados cadastrais, histórico de consultas e planos alimentares deste paciente serão removidos permanentemente.`}
              confirmLabel="Sim, apagar paciente"
              loading={deletingPaciente}
              errorMsg={deletePacienteError}
              onClose={() => {
                if (!deletingPaciente) {
                  setDeletePacienteModalOpen(false)
                  setDeletePacienteError(null)
                }
              }}
              onConfirm={handleConfirmDeletePaciente}
            />

            {/* Modal de confirmação para apagar consulta */}
            <ConfirmDeleteModal
              open={Boolean(consultaToDelete)}
              title="Apagar consulta?"
              description={`Tem certeza que deseja apagar a consulta registrada em ${formatDateBR(consultaToDelete?.data_consulta)}? O gráfico de evolução e a ficha corporal serão atualizados automaticamente.`}
              confirmLabel="Sim, apagar consulta"
              loading={deletingConsulta}
              errorMsg={deleteConsultaError}
              onClose={() => {
                if (!deletingConsulta) {
                  setConsultaToDelete(null)
                  setDeleteConsultaError(null)
                }
              }}
              onConfirm={handleConfirmDeleteConsulta}
            />
            {/* Modal de Geração / Edição de Plano Alimentar */}
            <GerarPlanoModal
              open={gerarPlanoModalOpen}
              paciente={paciente}
              consultas={consultas}
              onClose={() => setGerarPlanoModalOpen(false)}
              onSaved={handlePlanoSaved}
            />

            {/* Modal de confirmação para apagar plano alimentar */}
            <ConfirmDeleteModal
              open={Boolean(planoToDelete)}
              title="Apagar plano alimentar?"
              description="Tem certeza que deseja apagar este plano alimentar do histórico do paciente?"
              confirmLabel="Sim, apagar plano"
              loading={deletingPlano}
              errorMsg={deletePlanoError}
              onClose={() => {
                if (!deletingPlano) {
                  setPlanoToDelete(null)
                  setDeletePlanoError(null)
                }
              }}
              onConfirm={handleConfirmDeletePlano}
            />
          </>
        )}
      </div>
    </AppLayout>
  )
}
