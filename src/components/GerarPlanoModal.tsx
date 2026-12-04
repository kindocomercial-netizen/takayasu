import * as React from "react"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Clock,
  Droplets,
  Flame,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  neonClient,
  type Consulta,
  type Paciente,
  type PlanoAlimentar,
} from "@/lib/neon"
import {
  calcularNecessidadesNutricionais,
  gerarPlanoAlimentar,
  somarTotaisPlano,
  type ItemRefeicao,
  type PlanoAlimentarConteudo,
  type RefeicaoPlano,
} from "@/lib/planoAlimentarEngine"
import { cn } from "@/lib/utils"

interface GerarPlanoModalProps {
  open: boolean
  paciente: Paciente
  consultas: Consulta[]
  onClose: () => void
  onSaved: (novoPlano: PlanoAlimentar) => void
}

export function GerarPlanoModal(props: GerarPlanoModalProps) {
  if (!props.open) return null
  return <GerarPlanoModalContent {...props} />
}

function GerarPlanoModalContent({
  paciente,
  consultas,
  onClose,
  onSaved,
}: GerarPlanoModalProps) {
  const metasIniciais = React.useMemo(
    () => calcularNecessidadesNutricionais(paciente, consultas),
    [paciente, consultas]
  )

  const [step, setStep] = React.useState<"config" | "editor">("config")

  // Parâmetros editáveis da Etapa 1
  const [vetKcal, setVetKcal] = React.useState(String(metasIniciais.vet_kcal))
  const [protPct, setProtPct] = React.useState(
    String(metasIniciais.proteinas_pct)
  )
  const [carbPct, setCarbPct] = React.useState(
    String(metasIniciais.carboidratos_pct)
  )
  const [gordPct, setGordPct] = React.useState(
    String(metasIniciais.gorduras_pct)
  )
  const [refeicoesPorDia, setRefeicoesPorDia] = React.useState(
    metasIniciais.refeicoes_por_dia
  )
  const [hidratacaoMeta, setHidratacaoMeta] = React.useState(
    String(metasIniciais.hidratacao_meta_litros)
  )
  const [obsIniciais, setObsIniciais] = React.useState("")

  // Plano gerado e editável da Etapa 2
  const [planoDraft, setPlanoDraft] =
    React.useState<PlanoAlimentarConteudo | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [saving, onClose])

  const parsedVet = Math.max(1100, Number(vetKcal) || metasIniciais.vet_kcal)
  const parsedProtPct = Math.max(10, Math.min(50, Number(protPct) || 22))
  const parsedCarbPct = Math.max(15, Math.min(70, Number(carbPct) || 50))
  const parsedGordPct = Math.max(15, Math.min(45, Number(gordPct) || 28))
  const somaMacroPct = parsedProtPct + parsedCarbPct + parsedGordPct

  const previewProtG = Math.round((parsedVet * (parsedProtPct / 100)) / 4)
  const previewCarbG = Math.round((parsedVet * (parsedCarbPct / 100)) / 4)
  const previewGordG = Math.round((parsedVet * (parsedGordPct / 100)) / 9)

  const handleGenerateDraft = () => {
    setErrorMsg(null)
    if (Math.abs(somaMacroPct - 100) > 2) {
      setErrorMsg(
        `A soma dos percentuais de macronutrientes está em ${somaMacroPct}%. Ajuste para totalizar 100%.`
      )
      return
    }

    const generated = gerarPlanoAlimentar(paciente, consultas, {
      vetKcal: parsedVet,
      proteinasPct: parsedProtPct,
      carboidratosPct: parsedCarbPct,
      gordurasPct: parsedGordPct,
      refeicoesPorDia,
      hidratacaoMetaLitros:
        parseFloat(hidratacaoMeta.replace(",", ".")) ||
        metasIniciais.hidratacao_meta_litros,
      observacoesNutricionista: obsIniciais,
    })

    setPlanoDraft(generated)
    setStep("editor")
  }

  const updateRefeicao = (
    refId: string,
    updater: (ref: RefeicaoPlano) => RefeicaoPlano
  ) => {
    setPlanoDraft((prev) =>
      prev
        ? {
            ...prev,
            refeicoes: prev.refeicoes.map((r) =>
              r.id === refId ? updater(r) : r
            ),
          }
        : prev
    )
  }

  const updateItem = (
    refId: string,
    itemId: string,
    field: keyof ItemRefeicao,
    rawValue: string
  ) => {
    updateRefeicao(refId, (ref) => ({
      ...ref,
      itens: ref.itens.map((item) => {
        if (item.id !== itemId) return item
        if (
          field === "quantidade_g" ||
          field === "kcal" ||
          field === "proteinas_g" ||
          field === "carboidratos_g" ||
          field === "gorduras_g"
        ) {
          const parsed = parseFloat(rawValue.replace(",", "."))
          const numVal = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0

          // Se mudou a quantidade em gramas e havia valor anterior > 0, escala proporcionalmente kcal e macros!
          if (field === "quantidade_g" && item.quantidade_g > 0 && numVal > 0) {
            const ratio = numVal / item.quantidade_g
            return {
              ...item,
              quantidade_g: numVal,
              kcal: Math.round(item.kcal * ratio),
              proteinas_g: Number((item.proteinas_g * ratio).toFixed(1)),
              carboidratos_g: Number((item.carboidratos_g * ratio).toFixed(1)),
              gorduras_g: Number((item.gorduras_g * ratio).toFixed(1)),
            }
          }

          return { ...item, [field]: numVal }
        }
        return { ...item, [field]: rawValue }
      }),
    }))
  }

  const addItemToRefeicao = (refId: string) => {
    const newItem: ItemRefeicao = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      alimento: "Novo alimento",
      quantidade_g: 100,
      medida_caseira: "1 porção",
      kcal: 100,
      proteinas_g: 5,
      carboidratos_g: 15,
      gorduras_g: 2,
      grupo: "carboidrato",
    }
    updateRefeicao(refId, (ref) => ({
      ...ref,
      itens: [...ref.itens, newItem],
    }))
  }

  const removeItemFromRefeicao = (refId: string, itemId: string) => {
    updateRefeicao(refId, (ref) => ({
      ...ref,
      itens: ref.itens.filter((i) => i.id !== itemId),
    }))
  }

  const addRefeicao = () => {
    setPlanoDraft((prev) =>
      prev
        ? {
            ...prev,
            refeicoes: [
              ...prev.refeicoes,
              {
                id: `ref_custom_${Date.now()}`,
                nome: "Refeição extra",
                horario: "18:00",
                itens: [],
              },
            ],
          }
        : prev
    )
  }

  const removeRefeicao = (refId: string) => {
    setPlanoDraft((prev) =>
      prev
        ? {
            ...prev,
            refeicoes: prev.refeicoes.filter((r) => r.id !== refId),
          }
        : prev
    )
  }

  const handleSavePlano = async () => {
    if (!planoDraft) return
    setErrorMsg(null)
    setSaving(true)

    try {
      const totaisReais = somarTotaisPlano(planoDraft.refeicoes)
      const conteudoFinal: PlanoAlimentarConteudo = {
        ...planoDraft,
        gerado_em: new Date().toISOString(),
        vet_kcal: totaisReais.kcal > 0 ? totaisReais.kcal : planoDraft.vet_kcal,
      }

      const { data, error } = await neonClient
        .from("planos_alimentares")
        .insert({
          paciente_id: paciente.id,
          conteudo: conteudoFinal,
        })
        .select("*")
        .single()

      if (error || !data) {
        throw new Error(error?.message || "Erro ao salvar plano alimentar.")
      }

      onSaved(data)
    } catch (err) {
      console.error("Erro ao salvar plano alimentar:", err)
      setErrorMsg(
        "Não foi possível salvar o plano alimentar no banco de dados. Tente novamente."
      )
      setSaving(false)
    }
  }

  const totaisDraft = React.useMemo(
    () => (planoDraft ? somarTotaisPlano(planoDraft.refeicoes) : null),
    [planoDraft]
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gerar-plano-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose()
        }
      }}
    >
      <div className="relative my-4 w-full max-w-5xl rounded-2xl border-2 border-emerald-200 bg-white shadow-2xl shadow-emerald-950/20 overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-emerald-100 bg-emerald-50/60 px-6 py-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-600 text-white shadow-sm">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h2
                id="gerar-plano-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-slate-900"
              >
                {step === "config"
                  ? "Gerar Plano Alimentar — Parâmetros Clínicos"
                  : "Revisar e Personalizar Plano Alimentar"}
              </h2>
              <p className="truncate text-xs sm:text-sm text-slate-600">
                Paciente:{" "}
                <strong className="text-emerald-800">{paciente.nome}</strong> •
                Cálculo Mifflin-St Jeor + Base TACO
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-slate-500 hover:bg-emerald-50 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-6 space-y-6">
          {errorMsg && (
            <div className="flex items-center gap-2.5 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === "config" ? (
            <>
              {/* Cards de cálculo automático (TMB, GET, VET, Hidratação) */}
              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <div className="rounded-xl border-2 border-emerald-100 bg-emerald-50/40 p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Calculator className="h-3.5 w-3.5" />
                    TMB (Mifflin-St Jeor)
                  </span>
                  <p className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                    {metasIniciais.tmb_kcal}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      kcal
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {metasIniciais.peso_referencia_kg} kg •{" "}
                    {metasIniciais.altura_cm} cm • {metasIniciais.idade} anos
                  </p>
                </div>

                <div className="rounded-xl border-2 border-emerald-100 bg-emerald-50/40 p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5" />
                    GET Estimado
                  </span>
                  <p className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                    {metasIniciais.get_kcal}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      kcal
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Fator de atividade: {metasIniciais.fator_atividade}x
                  </p>
                </div>

                <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    VET Sugerido
                  </span>
                  <p className="font-display text-2xl font-extrabold text-emerald-900 mt-1">
                    {parsedVet}{" "}
                    <span className="text-xs font-semibold text-emerald-700">
                      kcal
                    </span>
                  </p>
                  <p className="text-[11px] text-emerald-800 mt-0.5 truncate">
                    {metasIniciais.estrategia_calorica}
                  </p>
                </div>

                <div className="rounded-xl border-2 border-emerald-100 bg-emerald-50/40 p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Droplets className="h-3.5 w-3.5" />
                    Meta de Hidratação
                  </span>
                  <p className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                    {Number(
                      parseFloat(hidratacaoMeta.replace(",", ".")) ||
                        metasIniciais.hidratacao_meta_litros
                    )
                      .toFixed(1)
                      .replace(".", ",")}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      L/dia
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Base: 35 ml/kg corporal
                  </p>
                </div>
              </div>

              {/* Avisos de cálculo + Filtros de Segurança Alimentar */}
              {(metasIniciais.filtros_aplicados.length > 0 ||
                metasIniciais.alertas_clinicos.length > 0 ||
                metasIniciais.avisos_calculo.length > 0) && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {metasIniciais.filtros_aplicados.length > 0 && (
                    <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        Filtros de Alergias e Restrições Ativos
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {metasIniciais.filtros_aplicados.map((filtro) => (
                          <span
                            key={filtro}
                            className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-900"
                          >
                            {filtro}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(metasIniciais.alertas_clinicos.length > 0 ||
                    metasIniciais.avisos_calculo.length > 0) && (
                    <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        Considerações Clínicas Aplicadas
                      </p>
                      <ul className="space-y-1 text-xs text-amber-900 list-disc pl-4">
                        {metasIniciais.alertas_clinicos.map((a, i) => (
                          <li key={`c-${i}`}>{a}</li>
                        ))}
                        {metasIniciais.avisos_calculo.map((a, i) => (
                          <li key={`v-${i}`}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Controles editáveis antes de gerar */}
              <div className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5 space-y-5">
                <p className="text-sm font-bold text-slate-900">
                  Ajuste fino dos parâmetros (opcional)
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="plano_vet" className="text-xs font-bold">
                      Meta Calórica (VET)
                    </Label>
                    <div className="relative">
                      <Input
                        id="plano_vet"
                        type="number"
                        step="50"
                        min="1100"
                        max="5000"
                        value={vetKcal}
                        onChange={(e) => setVetKcal(e.target.value)}
                        className="pr-14 border-2 border-emerald-200 bg-white font-bold"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                        kcal
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="plano_prot" className="text-xs font-bold">
                      Proteínas ({previewProtG} g)
                    </Label>
                    <div className="relative">
                      <Input
                        id="plano_prot"
                        type="number"
                        min="10"
                        max="50"
                        value={protPct}
                        onChange={(e) => setProtPct(e.target.value)}
                        className="pr-8 border-2 border-emerald-200 bg-white font-bold"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                        %
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="plano_carb" className="text-xs font-bold">
                      Carboidratos ({previewCarbG} g)
                    </Label>
                    <div className="relative">
                      <Input
                        id="plano_carb"
                        type="number"
                        min="15"
                        max="70"
                        value={carbPct}
                        onChange={(e) => setCarbPct(e.target.value)}
                        className="pr-8 border-2 border-emerald-200 bg-white font-bold"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                        %
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="plano_gord" className="text-xs font-bold">
                      Gorduras ({previewGordG} g)
                    </Label>
                    <div className="relative">
                      <Input
                        id="plano_gord"
                        type="number"
                        min="15"
                        max="45"
                        value={gordPct}
                        onChange={(e) => setGordPct(e.target.value)}
                        className="pr-8 border-2 border-emerald-200 bg-white font-bold"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                        %
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Número de refeições */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">
                      Número de refeições por dia (entre{" "}
                      {metasIniciais.horario_acorda} e{" "}
                      {metasIniciais.horario_dorme})
                    </Label>
                    <div className="grid grid-cols-4 gap-2">
                      {[3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRefeicoesPorDia(n)}
                          className={cn(
                            "h-10 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer hover:-translate-y-0.5",
                            refeicoesPorDia === n
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                              : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                          )}
                        >
                          {n} refeições
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="plano_agua" className="text-xs font-bold">
                      Meta de água diária
                    </Label>
                    <div className="relative">
                      <Input
                        id="plano_agua"
                        type="number"
                        step="0.1"
                        min="1"
                        max="6"
                        value={hidratacaoMeta}
                        onChange={(e) => setHidratacaoMeta(e.target.value)}
                        className="pr-16 border-2 border-emerald-200 bg-white font-bold"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                        litros
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="plano_obs_init" className="text-xs font-bold">
                    Observações iniciais da nutricionista (opcional)
                  </Label>
                  <textarea
                    id="plano_obs_init"
                    rows={2}
                    placeholder="Preferências do paciente, orientações pré/pós-treino, observações para a semana..."
                    value={obsIniciais}
                    onChange={(e) => setObsIniciais(e.target.value)}
                    className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none"
                  />
                </div>
              </div>

              {/* Rodapé Etapa 1 */}
              <div className="flex flex-col-reverse gap-3 border-t-2 border-emerald-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Soma de macros:{" "}
                  <strong
                    className={
                      Math.abs(somaMacroPct - 100) <= 2
                        ? "text-emerald-700"
                        : "text-red-600"
                    }
                  >
                    {somaMacroPct}%
                  </strong>
                </p>
                <div className="flex items-center justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="rounded-xl border-2 border-emerald-200 bg-white font-semibold"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={handleGenerateDraft}
                    className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 px-6 font-bold"
                  >
                    <Sparkles className="h-4 w-4" />
                    Gerar Cardápio Inteligente
                  </Button>
                </div>
              </div>
            </>
          ) : (
            planoDraft && (
              <>
                {/* Título + Totais Recalculados em Tempo Real */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-end">
                  <div className="lg:col-span-6 space-y-1.5">
                    <Label htmlFor="draft_titulo" className="text-xs font-bold">
                      Título do Plano Alimentar
                    </Label>
                    <Input
                      id="draft_titulo"
                      value={planoDraft.titulo}
                      onChange={(e) =>
                        setPlanoDraft((prev) =>
                          prev ? { ...prev, titulo: e.target.value } : prev
                        )
                      }
                      className="border-2 border-emerald-200 font-bold"
                    />
                  </div>

                  {totaisDraft && (
                    <div className="lg:col-span-6 grid grid-cols-4 gap-2">
                      <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 px-3 py-2 text-center">
                        <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                          Total
                        </span>
                        <span className="text-sm font-extrabold text-emerald-900">
                          {totaisDraft.kcal} kcal
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-center">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Prot.
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {totaisDraft.proteinas_g} g
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-center">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Carb.
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {totaisDraft.carboidratos_g} g
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-center">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Gord.
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {totaisDraft.gorduras_g} g
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Lista editável de Refeições */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                      Cardápio por Refeição ({planoDraft.refeicoes.length})
                    </h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addRefeicao}
                      className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-1.5 text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Nova Refeição
                    </Button>
                  </div>

                  {planoDraft.refeicoes.map((ref) => {
                    const refKcal = ref.itens.reduce(
                      (acc, i) => acc + (Number(i.kcal) || 0),
                      0
                    )
                    return (
                      <div
                        key={ref.id}
                        className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-100">
                          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                            <div className="relative w-28 shrink-0">
                              <Clock className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-600" />
                              <Input
                                value={ref.horario}
                                onChange={(e) =>
                                  updateRefeicao(ref.id, (r) => ({
                                    ...r,
                                    horario: e.target.value,
                                  }))
                                }
                                className="h-9 pl-8 text-xs font-bold border-emerald-200 bg-white"
                              />
                            </div>
                            <Input
                              value={ref.nome}
                              onChange={(e) =>
                                updateRefeicao(ref.id, (r) => ({
                                  ...r,
                                  nome: e.target.value,
                                }))
                              }
                              className="h-9 max-w-xs text-sm font-bold border-emerald-200 bg-white"
                            />
                            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
                              {Math.round(refKcal)} kcal
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => addItemToRefeicao(ref.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Alimento
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRefeicao(ref.id)}
                              className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-600 hover:text-white cursor-pointer"
                              title="Remover refeição"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {ref.itens.length === 0 ? (
                          <p className="text-xs text-slate-500 py-2">
                            Nenhum alimento nesta refeição. Clique em
                            &ldquo;+ Alimento&rdquo; para adicionar.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {ref.itens.map((item) => (
                              <div
                                key={item.id}
                                className="grid grid-cols-1 gap-2 rounded-xl border border-emerald-100 bg-white p-2.5 md:grid-cols-12 md:items-center"
                              >
                                <div className="md:col-span-5">
                                  <Input
                                    aria-label="Alimento"
                                    value={item.alimento}
                                    onChange={(e) =>
                                      updateItem(
                                        ref.id,
                                        item.id,
                                        "alimento",
                                        e.target.value
                                      )
                                    }
                                    className="h-9 text-xs font-semibold border-emerald-100"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2 md:col-span-4">
                                  <div className="relative">
                                    <Input
                                      aria-label="Gramas"
                                      type="number"
                                      min="0"
                                      value={item.quantidade_g}
                                      onChange={(e) =>
                                        updateItem(
                                          ref.id,
                                          item.id,
                                          "quantidade_g",
                                          e.target.value
                                        )
                                      }
                                      className="h-9 pr-7 text-xs font-bold border-emerald-100"
                                    />
                                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                                      g
                                    </span>
                                  </div>
                                  <Input
                                    aria-label="Medida caseira"
                                    value={item.medida_caseira}
                                    onChange={(e) =>
                                      updateItem(
                                        ref.id,
                                        item.id,
                                        "medida_caseira",
                                        e.target.value
                                      )
                                    }
                                    className="h-9 text-xs border-emerald-100"
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-2 md:col-span-3">
                                  <div className="relative w-24">
                                    <Input
                                      aria-label="Calorias"
                                      type="number"
                                      min="0"
                                      value={item.kcal}
                                      onChange={(e) =>
                                        updateItem(
                                          ref.id,
                                          item.id,
                                          "kcal",
                                          e.target.value
                                        )
                                      }
                                      className="h-9 pr-9 text-xs font-bold text-emerald-800 border-emerald-100"
                                    />
                                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-600">
                                      kcal
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeItemFromRefeicao(ref.id, item.id)
                                    }
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                    title="Remover alimento"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Observações da nutricionista */}
                <div className="space-y-1.5">
                  <Label htmlFor="draft_obs" className="text-xs font-bold">
                    Observações e recomendações adicionais da nutricionista
                  </Label>
                  <textarea
                    id="draft_obs"
                    rows={3}
                    placeholder="Condutas individuais, receitas rápidas, orientações de retorno..."
                    value={planoDraft.observacoes_nutricionista}
                    onChange={(e) =>
                      setPlanoDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              observacoes_nutricionista: e.target.value,
                            }
                          : prev
                      )
                    }
                    className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none"
                  />
                </div>

                <p className="rounded-xl border border-emerald-100 bg-emerald-50/40 px-4 py-2.5 text-[11px] text-slate-600">
                  {planoDraft.aviso_tecnico}
                </p>

                {/* Rodapé Etapa 2 */}
                <div className="flex flex-col-reverse gap-3 border-t-2 border-emerald-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("config")}
                    disabled={saving}
                    className="rounded-xl border-2 border-emerald-200 bg-white gap-2 font-semibold"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar aos parâmetros
                  </Button>

                  <div className="flex items-center justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onClose}
                      disabled={saving}
                      className="rounded-xl border-2 border-slate-200 bg-white font-semibold"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSavePlano}
                      disabled={saving}
                      className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 px-6 font-bold"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Salvando plano...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Salvar Plano Alimentar
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  )
}

