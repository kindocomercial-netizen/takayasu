import * as React from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  HeartPulse,
  Mail,
  Phone,
  User,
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

function formatDateBR(isoDate?: string | null): string {
  if (!isoDate) return "—"
  const datePart = isoDate.split("T")[0]
  const [y, m, d] = datePart.split("-")
  if (!y || !m || !d) return isoDate
  return `${d}/${m}/${y}`
}

function calcularIdade(dataNascimento?: string | null): number | null {
  if (!dataNascimento) return null
  const [y, m, d] = dataNascimento.split("T")[0].split("-").map(Number)
  if (!y || !m || !d) return null
  const hoje = new Date()
  let idade = hoje.getFullYear() - y
  const mesAtual = hoje.getMonth() + 1
  const diaAtual = hoje.getDate()
  if (mesAtual < m || (mesAtual === m && diaAtual < d)) {
    idade--
  }
  return idade >= 0 && idade < 130 ? idade : null
}

function calcularIMC(
  peso?: number | null,
  alturaCm?: number | null
): string | null {
  if (!peso || !alturaCm || peso <= 0 || alturaCm <= 0) return null
  const alturaM = Number(alturaCm) / 100
  const imc = Number(peso) / (alturaM * alturaM)
  if (!Number.isFinite(imc) || imc <= 0) return null
  return `${imc.toFixed(1)} kg/m²`
}

export function PacientePerfilPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const { user } = useAuth()

  const [paciente, setPaciente] = React.useState<Paciente | null>(null)
  const [consultas, setConsultas] = React.useState<Consulta[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [showSuccessBanner, setShowSuccessBanner] = React.useState<boolean>(
    Boolean(
      (location.state as { createdSuccess?: boolean } | null)?.createdSuccess
    )
  )

  React.useEffect(() => {
    async function loadPerfil() {
      if (!user?.id || !id) return
      setLoading(true)
      setError(null)
      try {
        const { data: pacienteData, error: pacienteError } = await neonClient
          .from("pacientes")
          .select("*")
          .eq("id", id)
          .eq("nutricionista_id", user.id)
          .maybeSingle()

        if (pacienteError) {
          throw new Error(pacienteError.message)
        }

        setPaciente(pacienteData ?? null)

        if (pacienteData) {
          const { data: consultasData, error: consultasError } =
            await neonClient
              .from("consultas")
              .select("*")
              .eq("paciente_id", pacienteData.id)
              .order("data_consulta", { ascending: false })

          if (consultasError) {
            throw new Error(consultasError.message)
          }

          setConsultas(consultasData ?? [])
        }
      } catch (err) {
        console.error("Erro ao carregar perfil do paciente:", err)
        setError(
          "Não foi possível carregar os dados do paciente. Tente recarregar a página."
        )
      } finally {
        setLoading(false)
      }
    }
    loadPerfil()
  }, [id, user?.id])

  const idade = calcularIdade(paciente?.data_nascimento)
  const imc = calcularIMC(paciente?.peso_inicial, paciente?.altura)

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

  return (
    <AppLayout
      title={paciente?.nome || "Perfil do Paciente"}
      subtitle="Prontuário completo sincronizado com o banco de dados Neon."
      actions={headerActions}
    >
      <div className="space-y-6">
        {showSuccessBanner && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-900 shadow-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>Paciente cadastrado com sucesso!</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSuccessBanner(false)}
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
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-emerald-50" />
            <div className="h-48 animate-pulse rounded-2xl bg-emerald-50" />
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
            {/* Card 1: Dados Pessoais */}
            <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
              <CardHeader className="flex flex-row items-center gap-4 border-b-2 border-emerald-100 p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">
                    Dados Pessoais
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Identificação e contato do paciente
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Data de Nascimento / Idade
                    </span>
                    <span className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-emerald-600" />
                      {formatDateBR(paciente.data_nascimento)}
                      {idade !== null ? ` (${idade} anos)` : ""}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Sexo
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.sexo || "Não informado"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      E-mail
                    </span>
                    <span className="font-bold text-slate-900 mt-1 flex items-center gap-1.5 truncate">
                      <Mail className="h-4 w-4 text-emerald-600 shrink-0" />
                      {paciente.email || "Não informado"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Telefone
                    </span>
                    <span className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                      <Phone className="h-4 w-4 text-emerald-600" />
                      {paciente.telefone || "Não informado"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      WhatsApp
                    </span>
                    <span className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                      <Phone className="h-4 w-4 text-emerald-600" />
                      {paciente.whatsapp || "Não informado"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Dados Clínicos */}
            <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
              <CardHeader className="flex flex-row items-center gap-4 border-b-2 border-emerald-100 p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                  <HeartPulse className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">
                    Avaliação Clínica
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Medidas iniciais, objetivos, patologias e restrições
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 text-sm">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Peso Inicial
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.peso_inicial
                        ? `${paciente.peso_inicial} kg`
                        : "—"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Altura
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.altura ? `${paciente.altura} cm` : "—"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      IMC Inicial
                    </span>
                    <span className="font-bold text-emerald-800 mt-1 block">
                      {imc || "—"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Nível de Atividade
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.nivel_atividade || "—"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-sm">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Objetivos
                    </span>
                    <p className="font-bold text-slate-900 mt-1">
                      {(paciente.objetivos ?? []).length > 0
                        ? paciente.objetivos?.join(", ")
                        : "Não informado"}
                    </p>
                    {paciente.objetivo_texto && (
                      <p className="text-xs text-slate-600 mt-1">
                        {paciente.objetivo_texto}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Patologias / Condições
                    </span>
                    <p className="font-bold text-slate-900 mt-1">
                      {(paciente.patologias ?? []).length > 0
                        ? paciente.patologias?.join(", ")
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Restrições Alimentares
                    </span>
                    <p className="font-bold text-slate-900 mt-1">
                      {(paciente.restricoes_alimentares ?? []).length > 0
                        ? paciente.restricoes_alimentares?.join(", ")
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Alergias Alimentares
                    </span>
                    <p className="font-bold text-slate-900 mt-1">
                      {(paciente.alergias ?? []).length > 0
                        ? paciente.alergias?.join(", ")
                        : "Não informado"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Hábitos e Rotina */}
            <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
              <CardHeader className="flex flex-row items-center gap-4 border-b-2 border-emerald-100 p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700">
                  <Activity className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">
                    Hábitos e Rotina
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Refeições, horários, hidratação e atividade física
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Refeições / dia
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.refeicoes_por_dia ?? "—"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Horário que acorda
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.horario_acorda || "—"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Horário que dorme
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.horario_dorme || "—"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Água por dia
                    </span>
                    <span className="font-bold text-slate-900 mt-1 block">
                      {paciente.litros_agua
                        ? `${paciente.litros_agua} litros`
                        : "—"}
                    </span>
                  </div>
                </div>

                {paciente.observacoes && (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
                    <span className="text-xs font-semibold text-slate-500 block">
                      Observações Gerais
                    </span>
                    <p className="text-slate-800 mt-1">{paciente.observacoes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Card 4: Histórico de Consultas */}
            <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
              <CardHeader className="border-b-2 border-emerald-100 p-6">
                <CardTitle className="text-lg font-bold">
                  Histórico de Consultas ({consultas.length})
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Consultas registradas para este paciente
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                {consultas.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Nenhuma consulta registrada para este paciente até o
                    momento.
                  </p>
                ) : (
                  <ul className="divide-y divide-emerald-100">
                    {consultas.map((c) => (
                      <li
                        key={c.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            Consulta em {formatDateBR(c.data_consulta)}
                          </p>
                          {c.observacoes && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {c.observacoes}
                            </p>
                          )}
                        </div>
                        <div className="text-xs text-slate-600">
                          Próximo retorno:{" "}
                          <span className="font-bold text-emerald-700">
                            {c.proximo_retorno
                              ? formatDateBR(c.proximo_retorno)
                              : "Não agendado"}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
