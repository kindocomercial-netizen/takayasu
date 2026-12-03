import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  Plus,
  Save,
  User,
  X,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/contexts/AuthContext"
import { neonClient } from "@/lib/neon"
import { cn } from "@/lib/utils"

type TabId = "pessoal" | "clinico" | "habitos"

const SEXO_OPCOES = ["Feminino", "Masculino", "Outro"] as const

const OBJETIVOS_OPCOES = [
  "Emagrecer",
  "Ganhar massa",
  "Controlar diabetes",
  "Saúde geral",
  "Performance esportiva",
  "Reeducação alimentar",
] as const

const NIVEL_ATIVIDADE_OPCOES = [
  "Sedentário",
  "Levemente ativo",
  "Moderadamente ativo",
  "Muito ativo",
  "Extremamente ativo",
] as const

const PATOLOGIAS_OPCOES = [
  "Diabetes",
  "Hipertensão",
  "Hipotireoidismo",
  "Hipertireoidismo",
  "Síndrome do ovário policístico",
  "Doença celíaca",
  "Colesterol alto",
] as const

const RESTRICOES_OPCOES = [
  "Lactose",
  "Glúten",
  "Açúcar",
  "Carne vermelha",
  "Frutos do mar",
] as const

const ALERGIAS_OPCOES = [
  "Amendoim",
  "Leite",
  "Ovo",
  "Soja",
  "Trigo",
  "Frutos do mar",
] as const

function formatPhoneBR(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (!digits) return ""
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

function calcularIdade(dataNascimento: string): number | null {
  if (!dataNascimento) return null
  const [y, m, d] = dataNascimento.split("-").map(Number)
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
  pesoStr: string,
  alturaCmStr: string
): { valor: string; classificacao: string } | null {
  const peso = parseFloat(pesoStr.replace(",", "."))
  const alturaCm = parseFloat(alturaCmStr.replace(",", "."))
  if (!peso || !alturaCm || peso <= 0 || alturaCm <= 0) return null
  const alturaM = alturaCm / 100
  const imc = peso / (alturaM * alturaM)
  if (!Number.isFinite(imc) || imc <= 0) return null

  let classificacao: string
  if (imc < 18.5) classificacao = "Abaixo do peso"
  else if (imc < 25) classificacao = "Peso normal"
  else if (imc < 30) classificacao = "Sobrepeso"
  else if (imc < 35) classificacao = "Obesidade Grau I"
  else if (imc < 40) classificacao = "Obesidade Grau II"
  else classificacao = "Obesidade Grau III"

  return {
    valor: imc.toFixed(1),
    classificacao,
  }
}

/**
 * Converte números digitados para formato de hora HH:MM
 * Ex: "6" -> "06:00", "630" -> "06:30", "23" -> "23:00", "2230" -> "22:30"
 */
function converterNumeroParaHora(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""

  if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
    const [h, m] = trimmed.split(":").map(Number)
    const hh = String(Math.min(23, Math.max(0, h))).padStart(2, "0")
    const mm = String(Math.min(59, Math.max(0, m))).padStart(2, "0")
    return `${hh}:${mm}`
  }

  const digits = trimmed.replace(/\D/g, "").slice(0, 4)
  if (!digits) return ""

  let hours: number
  let minutes: number

  if (digits.length <= 2) {
    hours = parseInt(digits, 10)
    minutes = 0
  } else if (digits.length === 3) {
    hours = parseInt(digits.slice(0, 1), 10)
    minutes = parseInt(digits.slice(1, 3), 10)
  } else {
    hours = parseInt(digits.slice(0, 2), 10)
    minutes = parseInt(digits.slice(2, 4), 10)
  }

  hours = Math.min(23, Math.max(0, hours))
  minutes = Math.min(59, Math.max(0, minutes))

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

interface MultiSelectWithCustomProps {
  label: string
  options: readonly string[]
  selected: string[]
  onChange: (next: string[]) => void
  customInputValue: string
  onCustomInputChange: (val: string) => void
  customPlaceholder?: string
}

function MultiSelectWithCustom({
  label,
  options,
  selected,
  onChange,
  customInputValue,
  onCustomInputChange,
  customPlaceholder = "Digite outro item e clique em Adicionar...",
}: MultiSelectWithCustomProps) {
  const isNenhum = selected.includes("Nenhum")

  const toggleOption = (option: string) => {
    if (option === "Nenhum") {
      if (isNenhum) {
        onChange([])
      } else {
        onChange(["Nenhum"])
      }
      return
    }

    const withoutNenhum = selected.filter((item) => item !== "Nenhum")
    if (withoutNenhum.includes(option)) {
      onChange(withoutNenhum.filter((item) => item !== option))
    } else {
      onChange([...withoutNenhum, option])
    }
  }

  const handleAddCustom = () => {
    const clean = customInputValue.trim()
    if (!clean) return
    const withoutNenhum = selected.filter((item) => item !== "Nenhum")
    if (!withoutNenhum.includes(clean)) {
      onChange([...withoutNenhum, clean])
    }
    onCustomInputChange("")
  }

  const customAddedItems = selected.filter(
    (item) => item !== "Nenhum" && !options.includes(item)
  )

  return (
    <div className="space-y-3 rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5">
      <Label className="text-sm font-bold text-slate-900">{label}</Label>

      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option)
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggleOption(option)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                active
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                  : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
              )}
            >
              {active && <Check className="h-3.5 w-3.5" />}
              {option}
            </button>
          )
        })}

        {/* Opção "Nenhum" */}
        <button
          type="button"
          onClick={() => toggleOption("Nenhum")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
            isNenhum
              ? "border-slate-700 bg-slate-800 text-white shadow-2xs"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
          )}
        >
          {isNenhum && <Check className="h-3.5 w-3.5" />}
          Nenhum
        </button>
      </div>

      {/* Tags adicionadas livremente */}
      {customAddedItems.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {customAddedItems.map((customItem) => (
            <span
              key={customItem}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-500 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900"
            >
              {customItem}
              <button
                type="button"
                onClick={() =>
                  onChange(selected.filter((item) => item !== customItem))
                }
                className="rounded-full p-0.5 text-emerald-700 hover:bg-emerald-200/70 cursor-pointer"
                aria-label={`Remover ${customItem}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Campo para adicionar livremente */}
      <div className="flex flex-col sm:flex-row gap-2 pt-1">
        <Input
          placeholder={customPlaceholder}
          value={customInputValue}
          onChange={(e) => onCustomInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              handleAddCustom()
            }
          }}
          className="h-10 rounded-xl border-2 border-emerald-200 bg-white text-xs sm:text-sm"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddCustom}
          className="h-10 rounded-xl border-2 border-emerald-200 bg-white px-4 font-semibold text-emerald-800 hover:bg-emerald-50 shrink-0"
        >
          <Plus className="h-4 w-4" />
          Adicionar
        </Button>
      </div>
    </div>
  )
}

export function NovoPacientePage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [activeTab, setActiveTab] = React.useState<TabId>("pessoal")
  const [submitting, setSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)

  // Aba 1 — Pessoal
  const [nome, setNome] = React.useState("")
  const [dataNascimento, setDataNascimento] = React.useState("")
  const [sexo, setSexo] = React.useState<string>("")
  const [telefone, setTelefone] = React.useState("")
  const [whatsapp, setWhatsapp] = React.useState("")
  const [email, setEmail] = React.useState("")

  // Aba 2 — Clínico
  const [peso, setPeso] = React.useState("")
  const [altura, setAltura] = React.useState("")
  const [objetivos, setObjetivos] = React.useState<string[]>([])
  const [objetivoTexto, setObjetivoTexto] = React.useState("")
  const [nivelAtividade, setNivelAtividade] = React.useState("")
  const [patologias, setPatologias] = React.useState<string[]>([])
  const [patologiaCustom, setPatologiaCustom] = React.useState("")
  const [restricoes, setRestricoes] = React.useState<string[]>([])
  const [restricaoCustom, setRestricaoCustom] = React.useState("")
  const [alergias, setAlergias] = React.useState<string[]>([])
  const [alergiaCustom, setAlergiaCustom] = React.useState("")
  const [medicamentos, setMedicamentos] = React.useState("")
  const [suplementos, setSuplementos] = React.useState("")

  // Aba 3 — Hábitos
  const [refeicoesPorDia, setRefeicoesPorDia] = React.useState("")
  const [horarioAcorda, setHorarioAcorda] = React.useState("")
  const [horarioDorme, setHorarioDorme] = React.useState("")
  const [litrosAgua, setLitrosAgua] = React.useState("")
  const [praticaAtividade, setPraticaAtividade] = React.useState<
    boolean | null
  >(null)
  const [atividadeDescricao, setAtividadeDescricao] = React.useState("")
  const [observacoes, setObservacoes] = React.useState("")

  const idadeCalculada = calcularIdade(dataNascimento)
  const imcCalculado = calcularIMC(peso, altura)

  const toggleObjetivo = (obj: string) => {
    setObjetivos((prev) =>
      prev.includes(obj) ? prev.filter((item) => item !== obj) : [...prev, obj]
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const cleanNome = nome.trim()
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

      // Incluir eventuais textos digitados nos campos de adição livre que não clicaram em "Adicionar"
      const finalPatologias = [...patologias]
      if (
        patologiaCustom.trim() &&
        !finalPatologias.includes(patologiaCustom.trim())
      ) {
        finalPatologias.push(patologiaCustom.trim())
      }

      const finalRestricoes = [...restricoes]
      if (
        restricaoCustom.trim() &&
        !finalRestricoes.includes(restricaoCustom.trim())
      ) {
        finalRestricoes.push(restricaoCustom.trim())
      }

      const finalAlergias = [...alergias]
      if (
        alergiaCustom.trim() &&
        !finalAlergias.includes(alergiaCustom.trim())
      ) {
        finalAlergias.push(alergiaCustom.trim())
      }

      const pesoNum = peso ? parseFloat(peso.replace(",", ".")) : null
      const alturaNum = altura ? parseFloat(altura.replace(",", ".")) : null
      const refeicoesNum = refeicoesPorDia
        ? parseInt(refeicoesPorDia, 10)
        : null
      const aguaNum = litrosAgua
        ? parseFloat(litrosAgua.replace(",", "."))
        : null

      const horaAcordaFormatada = horarioAcorda
        ? converterNumeroParaHora(horarioAcorda)
        : null
      const horaDormeFormatada = horarioDorme
        ? converterNumeroParaHora(horarioDorme)
        : null

      const { data: novoPaciente, error: insertError } = await neonClient
        .from("pacientes")
        .insert({
          nutricionista_id: user.id,
          nome: cleanNome,
          data_nascimento: dataNascimento || null,
          sexo: sexo || null,
          telefone: telefone.trim() || null,
          whatsapp: whatsapp.trim() || null,
          email: email.trim() || null,
          peso_inicial:
            pesoNum !== null && Number.isFinite(pesoNum) ? pesoNum : null,
          altura:
            alturaNum !== null && Number.isFinite(alturaNum) ? alturaNum : null,
          objetivos: objetivos.length > 0 ? objetivos : null,
          objetivo_texto: objetivoTexto.trim() || null,
          nivel_atividade: nivelAtividade || null,
          patologias: finalPatologias.length > 0 ? finalPatologias : null,
          restricoes_alimentares:
            finalRestricoes.length > 0 ? finalRestricoes : null,
          alergias: finalAlergias.length > 0 ? finalAlergias : null,
          medicamentos: medicamentos.trim() || null,
          suplementos: suplementos.trim() || null,
          refeicoes_por_dia:
            refeicoesNum !== null && Number.isFinite(refeicoesNum)
              ? refeicoesNum
              : null,
          horario_acorda: horaAcordaFormatada,
          horario_dorme: horaDormeFormatada,
          litros_agua:
            aguaNum !== null && Number.isFinite(aguaNum) ? aguaNum : null,
          atividade_fisica: praticaAtividade,
          atividade_fisica_descricao:
            praticaAtividade && atividadeDescricao.trim()
              ? atividadeDescricao.trim()
              : null,
          observacoes: observacoes.trim() || null,
        })
        .select("*")
        .single()

      if (insertError || !novoPaciente) {
        throw new Error(
          insertError?.message || "Erro ao salvar o cadastro do paciente."
        )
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

  const tabs: { id: TabId; label: string; step: number; icon: typeof User }[] =
    [
      { id: "pessoal", label: "Pessoal", step: 1, icon: User },
      { id: "clinico", label: "Clínico", step: 2, icon: HeartPulse },
      { id: "habitos", label: "Hábitos", step: 3, icon: Activity },
    ]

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

        {/* Seletor das 3 Abas: Pessoal, Clínico e Hábitos */}
        <div className="grid grid-cols-3 gap-3 rounded-2xl border-2 border-emerald-200 bg-white p-2 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-2.5 rounded-xl py-3 px-4 text-xs sm:text-sm font-bold transition-all cursor-pointer",
                  isActive
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>
                  {tab.step}. {tab.label}
                </span>
              </button>
            )
          })}
        </div>

        {/* ABA 1 — PESSOAL */}
        {activeTab === "pessoal" && (
          <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
            <CardHeader className="border-b-2 border-emerald-100 p-6">
              <CardTitle className="text-lg font-bold text-slate-900">
                Aba 1 — Dados Pessoais
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500">
                Informações de identificação e contato do paciente.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              {/* Nome Completo */}
              <div className="space-y-2">
                <Label htmlFor="nome" className="text-sm font-bold">
                  Nome completo <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nome"
                  placeholder="Ex: Maria Clara Oliveira"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  className="border-2 border-emerald-200"
                />
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Data de Nascimento + Cálculo Automático da Idade */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="data_nascimento"
                      className="text-sm font-bold"
                    >
                      Data de nascimento
                    </Label>
                    {idadeCalculada !== null && (
                      <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        Idade: {idadeCalculada}{" "}
                        {idadeCalculada === 1 ? "ano" : "anos"}
                      </span>
                    )}
                  </div>
                  <Input
                    id="data_nascimento"
                    type="date"
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                    className="border-2 border-emerald-200"
                  />
                </div>

                {/* Sexo (seleção única) */}
                <div className="space-y-2">
                  <Label className="text-sm font-bold">Sexo</Label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {SEXO_OPCOES.map((opcao) => {
                      const active = sexo === opcao
                      return (
                        <button
                          key={opcao}
                          type="button"
                          onClick={() => setSexo(active ? "" : opcao)}
                          className={cn(
                            "flex h-11 items-center justify-center rounded-xl border-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                            active
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                              : "border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50"
                          )}
                        >
                          {opcao}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Telefone */}
                <div className="space-y-2">
                  <Label htmlFor="telefone" className="text-sm font-bold">
                    Telefone
                  </Label>
                  <Input
                    id="telefone"
                    type="tel"
                    placeholder="(11) 3333-4444"
                    value={telefone}
                    onChange={(e) => setTelefone(formatPhoneBR(e.target.value))}
                    className="border-2 border-emerald-200"
                  />
                </div>

                {/* WhatsApp */}
                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className="text-sm font-bold">
                    WhatsApp
                  </Label>
                  <Input
                    id="whatsapp"
                    type="tel"
                    placeholder="(11) 98888-7777"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(formatPhoneBR(e.target.value))}
                    className="border-2 border-emerald-200"
                  />
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-bold">
                    E-mail
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="paciente@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border-2 border-emerald-200"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ABA 2 — CLÍNICO */}
        {activeTab === "clinico" && (
          <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
            <CardHeader className="border-b-2 border-emerald-100 p-6">
              <CardTitle className="text-lg font-bold text-slate-900">
                Aba 2 — Avaliação Clínica
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500">
                Medidas antropométricas, objetivos, patologias, restrições e
                alergias.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              {/* Peso, Altura e IMC Automático */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Peso atual em kg */}
                <div className="space-y-2">
                  <Label htmlFor="peso" className="text-sm font-bold">
                    Peso atual
                  </Label>
                  <div className="relative">
                    <Input
                      id="peso"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 68.5"
                      value={peso}
                      onChange={(e) => setPeso(e.target.value)}
                      className="pr-12 border-2 border-emerald-200"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      kg
                    </span>
                  </div>
                </div>

                {/* Altura em cm */}
                <div className="space-y-2">
                  <Label htmlFor="altura" className="text-sm font-bold">
                    Altura
                  </Label>
                  <div className="relative">
                    <Input
                      id="altura"
                      type="number"
                      step="1"
                      min="0"
                      placeholder="Ex: 168"
                      value={altura}
                      onChange={(e) => setAltura(e.target.value)}
                      className="pr-12 border-2 border-emerald-200"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      cm
                    </span>
                  </div>
                </div>

                {/* IMC Calculado Automaticamente (Somente Leitura) */}
                <div className="space-y-2">
                  <Label htmlFor="imc" className="text-sm font-bold">
                    IMC (calculado automaticamente)
                  </Label>
                  <Input
                    id="imc"
                    readOnly
                    value={
                      imcCalculado
                        ? `${imcCalculado.valor} kg/m² (${imcCalculado.classificacao})`
                        : "Preencha peso e altura"
                    }
                    className="border-2 border-emerald-200 bg-emerald-50/60 font-bold text-emerald-900 cursor-default"
                  />
                </div>
              </div>

              {/* Objetivo (múltipla escolha + campo livre adicional) */}
              <div className="space-y-3 rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5">
                <Label className="text-sm font-bold text-slate-900">
                  Objetivo (múltipla escolha)
                </Label>
                <div className="flex flex-wrap gap-2">
                  {OBJETIVOS_OPCOES.map((obj) => {
                    const active = objetivos.includes(obj)
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => toggleObjetivo(obj)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                          active
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                            : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                        )}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        {obj}
                      </button>
                    )
                  })}
                </div>
                <div className="pt-2">
                  <Label
                    htmlFor="objetivo_texto"
                    className="text-xs font-semibold text-slate-600 mb-1.5 block"
                  >
                    Detalhes adicionais sobre o objetivo (texto livre)
                  </Label>
                  <Input
                    id="objetivo_texto"
                    placeholder="Descreva metas específicas ou observações sobre o objetivo..."
                    value={objetivoTexto}
                    onChange={(e) => setObjetivoTexto(e.target.value)}
                    className="border-2 border-emerald-200 bg-white"
                  />
                </div>
              </div>

              {/* Nível de atividade física (seleção única) */}
              <div className="space-y-2.5">
                <Label className="text-sm font-bold text-slate-900">
                  Nível de atividade física
                </Label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                  {NIVEL_ATIVIDADE_OPCOES.map((nivel) => {
                    const active = nivelAtividade === nivel
                    return (
                      <button
                        key={nivel}
                        type="button"
                        onClick={() =>
                          setNivelAtividade(active ? "" : nivel)
                        }
                        className={cn(
                          "flex items-center justify-center rounded-xl border-2 px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer text-center",
                          active
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                            : "border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50"
                        )}
                      >
                        {nivel}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Patologias ou condições de saúde */}
              <MultiSelectWithCustom
                label="Patologias ou condições de saúde"
                options={PATOLOGIAS_OPCOES}
                selected={patologias}
                onChange={setPatologias}
                customInputValue={patologiaCustom}
                onCustomInputChange={setPatologiaCustom}
                customPlaceholder="Adicionar outra patologia ou condição..."
              />

              {/* Restrições alimentares */}
              <MultiSelectWithCustom
                label="Restrições alimentares"
                options={RESTRICOES_OPCOES}
                selected={restricoes}
                onChange={setRestricoes}
                customInputValue={restricaoCustom}
                onCustomInputChange={setRestricaoCustom}
                customPlaceholder="Adicionar outra restrição alimentar..."
              />

              {/* Alergias alimentares */}
              <MultiSelectWithCustom
                label="Alergias alimentares"
                options={ALERGIAS_OPCOES}
                selected={alergias}
                onChange={setAlergias}
                customInputValue={alergiaCustom}
                onCustomInputChange={setAlergiaCustom}
                customPlaceholder="Adicionar outra alergia alimentar..."
              />

              {/* Medicamentos e Suplementos */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="medicamentos" className="text-sm font-bold">
                    Medicamentos contínuos
                  </Label>
                  <textarea
                    id="medicamentos"
                    rows={3}
                    placeholder="Informe medicamentos de uso contínuo e dosagens..."
                    value={medicamentos}
                    onChange={(e) => setMedicamentos(e.target.value)}
                    className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="suplementos" className="text-sm font-bold">
                    Suplementos em uso
                  </Label>
                  <textarea
                    id="suplementos"
                    rows={3}
                    placeholder="Whey protein, creatina, vitaminas, ômega-3..."
                    value={suplementos}
                    onChange={(e) => setSuplementos(e.target.value)}
                    className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ABA 3 — HÁBITOS */}
        {activeTab === "habitos" && (
          <Card className="rounded-2xl border-2 border-emerald-200 bg-white shadow-md shadow-emerald-950/5">
            <CardHeader className="border-b-2 border-emerald-100 p-6">
              <CardTitle className="text-lg font-bold text-slate-900">
                Aba 3 — Rotina e Hábitos
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500">
                Alimentação diária, horários de sono, hidratação e exercícios.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {/* Quantas refeições faz por dia */}
                <div className="space-y-2">
                  <Label htmlFor="refeicoes" className="text-sm font-bold">
                    Refeições por dia
                  </Label>
                  <Input
                    id="refeicoes"
                    type="number"
                    min="1"
                    max="15"
                    placeholder="Ex: 4"
                    value={refeicoesPorDia}
                    onChange={(e) => setRefeicoesPorDia(e.target.value)}
                    className="border-2 border-emerald-200"
                  />
                </div>

                {/* Horário que acorda */}
                <div className="space-y-2">
                  <Label htmlFor="horario_acorda" className="text-sm font-bold">
                    Horário que acorda
                  </Label>
                  <div className="relative">
                    <Input
                      id="horario_acorda"
                      type="text"
                      inputMode="numeric"
                      placeholder="Ex: 6 ou 630 → 06:30"
                      value={horarioAcorda}
                      onChange={(e) => setHorarioAcorda(e.target.value)}
                      onBlur={() => {
                        if (horarioAcorda.trim()) {
                          setHorarioAcorda(
                            converterNumeroParaHora(horarioAcorda)
                          )
                        }
                      }}
                      className="pr-18 border-2 border-emerald-200"
                    />
                    {horarioAcorda.trim() && (
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                        <Clock className="h-3 w-3" />
                        {converterNumeroParaHora(horarioAcorda)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Horário que dorme */}
                <div className="space-y-2">
                  <Label htmlFor="horario_dorme" className="text-sm font-bold">
                    Horário que dorme
                  </Label>
                  <div className="relative">
                    <Input
                      id="horario_dorme"
                      type="text"
                      inputMode="numeric"
                      placeholder="Ex: 23 ou 2230 → 22:30"
                      value={horarioDorme}
                      onChange={(e) => setHorarioDorme(e.target.value)}
                      onBlur={() => {
                        if (horarioDorme.trim()) {
                          setHorarioDorme(converterNumeroParaHora(horarioDorme))
                        }
                      }}
                      className="pr-18 border-2 border-emerald-200"
                    />
                    {horarioDorme.trim() && (
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                        <Clock className="h-3 w-3" />
                        {converterNumeroParaHora(horarioDorme)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quantidade de água por dia */}
                <div className="space-y-2">
                  <Label htmlFor="litros_agua" className="text-sm font-bold">
                    Água por dia
                  </Label>
                  <div className="relative">
                    <Input
                      id="litros_agua"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 2.5"
                      value={litrosAgua}
                      onChange={(e) => setLitrosAgua(e.target.value)}
                      className="pr-16 border-2 border-emerald-200"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      litros
                    </span>
                  </div>
                </div>
              </div>

              {/* Pratica atividade física (sim/não) */}
              <div className="space-y-4 rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5">
                <div className="space-y-2">
                  <Label className="text-sm font-bold text-slate-900">
                    Pratica atividade física?
                  </Label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setPraticaAtividade(true)}
                      className={cn(
                        "flex h-10 w-28 items-center justify-center rounded-xl border-2 text-xs font-bold transition-all cursor-pointer",
                        praticaAtividade === true
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                          : "border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50"
                      )}
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPraticaAtividade(false)
                        setAtividadeDescricao("")
                      }}
                      className={cn(
                        "flex h-10 w-28 items-center justify-center rounded-xl border-2 text-xs font-bold transition-all cursor-pointer",
                        praticaAtividade === false
                          ? "border-slate-700 bg-slate-800 text-white shadow-2xs"
                          : "border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50"
                      )}
                    >
                      Não
                    </button>
                  </div>
                </div>

                {praticaAtividade === true && (
                  <div className="space-y-2 pt-1">
                    <Label
                      htmlFor="atividade_descricao"
                      className="text-xs font-bold text-emerald-900"
                    >
                      Qual atividade e frequência semanal?
                    </Label>
                    <Input
                      id="atividade_descricao"
                      placeholder="Ex: Musculação 4x por semana e corrida 2x por semana"
                      value={atividadeDescricao}
                      onChange={(e) => setAtividadeDescricao(e.target.value)}
                      className="border-2 border-emerald-200 bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Observações gerais */}
              <div className="space-y-2">
                <Label htmlFor="observacoes" className="text-sm font-bold">
                  Observações gerais
                </Label>
                <textarea
                  id="observacoes"
                  rows={4}
                  placeholder="Anotações adicionais sobre rotina, preferências alimentares ou histórico clínico..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
                />
              </div>
            </CardContent>
          </Card>
        )}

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

