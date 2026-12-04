import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react"
import { AppLayout } from "@/components/AppLayout"
import { PacienteFormTabs } from "@/components/PacienteFormTabs"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { neonClient } from "@/lib/neon"
import {
  buildPacienteDbPayload,
  createEmptyPacienteForm,
  type PacienteFormValues,
  type PacienteTabId,
} from "@/lib/pacienteForm"

const TAB_DESCRIPTIONS: Record<
  PacienteTabId,
  { title: string; subtitle: string }
> = {
  pessoal: {
    title: "Aba 1 — Dados Pessoais",
    subtitle:
      "Informações de identificação, contato e data de início do tratamento.",
  },
  clinico: {
    title: "Aba 2 — Avaliação Clínica",
    subtitle:
      "Medidas antropométricas, objetivos, patologias, restrições e alergias.",
  },
  habitos: {
    title: "Aba 3 — Rotina e Hábitos",
    subtitle:
      "Alimentação diária, horários de sono, hidratação e atividade física.",
  },
}

export function NovoPacientePage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [activeTab, setActiveTab] = React.useState<PacienteTabId>("pessoal")
  const [formValues, setFormValues] = React.useState<PacienteFormValues>(
    createEmptyPacienteForm
  )
  const [submitting, setSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const cleanNome = formValues.nome.trim()
    if (!cleanNome) {
      setActiveTab("pessoal")
      setErrorMsg("O campo Nome completo é obrigatório.")
      return
    }

    if (!user?.id) {
      setErrorMsg("Sessão inválida. Faça login novamente.")
      return
    }

    setSubmitting(true)
    try {
      // Garantir que o registro da nutricionista existe na tabela nutricionistas
      const { error: nutriUpsertError } = await neonClient
        .from("nutricionistas")
        .upsert(
          {
            id: user.id,
            nome: user.name || user.email.split("@")[0],
            email: user.email,
          },
          { onConflict: "id" }
        )

      if (nutriUpsertError) {
        console.warn("Aviso ao sincronizar nutricionista:", nutriUpsertError)
      }

      const payload = buildPacienteDbPayload(formValues)

      const { data: novoPaciente, error: insertError } = await neonClient
        .from("pacientes")
        .insert({
          nutricionista_id: user.id,
          ...payload,
        })
        .select("*")
        .single()

      if (insertError || !novoPaciente) {
        throw new Error(
          insertError?.message || "Erro ao salvar o cadastro do paciente."
        )
      }

      // Se a nutricionista informou a data de início do tratamento, registra automaticamente como a primeira consulta
      const dataInicio = formValues.dataInicioTratamento.trim()
      if (dataInicio) {
        const { error: consultaError } = await neonClient
          .from("consultas")
          .insert({
            paciente_id: novoPaciente.id,
            data_consulta: dataInicio,
            peso: payload.peso_inicial,
            observacoes: "Primeira consulta — início do tratamento",
          })

        if (consultaError) {
          console.error(
            "Paciente salvo, mas houve erro ao registrar a primeira consulta:",
            consultaError
          )
        }
      }

      setSuccessMsg("Paciente cadastrado com sucesso! Redirecionando...")
      window.setTimeout(() => {
        navigate(`/pacientes/${novoPaciente.id}`, {
          state: { createdSuccess: true },
        })
      }, 600)
    } catch (err) {
      console.error("Erro ao cadastrar paciente:", err)
      setErrorMsg(
        "Não foi possível salvar o paciente. Verifique os dados e tente novamente."
      )
      setSubmitting(false)
    }
  }

  const headerActions = (
    <Button
      asChild
      variant="outline"
      size="sm"
      className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-2 h-10 px-4 font-semibold"
    >
      <Link to="/pacientes">
        <ArrowLeft className="h-4 w-4" />
        Voltar para Pacientes
      </Link>
    </Button>
  )

  const currentTabInfo = TAB_DESCRIPTIONS[activeTab]

  return (
    <AppLayout
      title="Novo Paciente"
      subtitle="Preencha os dados nas 3 abas abaixo. Apenas o nome completo é obrigatório."
      actions={headerActions}
    >
      <form onSubmit={handleSave} className="space-y-6" noValidate>
        {errorMsg && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-800 shadow-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
          <CardHeader className="border-b-2 border-emerald-100 p-6">
            <CardTitle className="text-lg font-bold text-slate-900">
              {currentTabInfo.title}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-slate-500">
              {currentTabInfo.subtitle}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            <PacienteFormTabs
              values={formValues}
              onChange={setFormValues}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              showTreatmentStartDate
              idPrefix="novo"
            />
          </CardContent>
        </Card>

        {/* Rodapé de Navegação entre Abas + Botão Salvar */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border-2 border-emerald-200 bg-white p-5 shadow-md shadow-emerald-950/5">
          <div className="flex items-center gap-3">
            {activeTab !== "pessoal" && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setActiveTab(activeTab === "habitos" ? "clinico" : "pessoal")
                }
                className="rounded-xl border-2 border-emerald-200 gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Aba anterior
              </Button>
            )}

            {activeTab !== "habitos" && (
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setActiveTab(activeTab === "pessoal" ? "clinico" : "habitos")
                }
                className="rounded-xl border-2 border-emerald-200 gap-2 font-bold"
              >
                Próxima aba
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 px-6 font-bold"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando paciente...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Salvar Paciente
              </>
            )}
          </Button>
        </div>
      </form>
    </AppLayout>
  )
}
