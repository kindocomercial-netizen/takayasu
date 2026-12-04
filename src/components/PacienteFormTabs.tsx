import * as React from "react"
import {
  Activity,
  Armchair,
  BeanOff,
  Beef,
  Bike,
  CalendarPlus,
  CandyOff,
  Check,
  Clock,
  Droplet,
  Dumbbell,
  EggOff,
  FishOff,
  Flame,
  Footprints,
  HeartPulse,
  MilkOff,
  NutOff,
  Plus,
  Salad,
  ShieldCheck,
  Snowflake,
  Stethoscope,
  TrendingDown,
  Trophy,
  User,
  WheatOff,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { GenderFigure } from "@/components/MetricIllustrations"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  ALERGIAS_OPCOES,
  calcularIdade,
  calcularIMC,
  converterNumeroParaHora,
  formatPhoneBR,
  NIVEL_ATIVIDADE_OPCOES,
  OBJETIVOS_OPCOES,
  PATOLOGIAS_OPCOES,
  RESTRICOES_OPCOES,
  SEXO_OPCOES,
  toLocalISODate,
  type PacienteFormValues,
  type PacienteTabId,
} from "@/lib/pacienteForm"
import { cn } from "@/lib/utils"

const OBJETIVO_ICONS: Record<string, LucideIcon> = {
  Emagrecer: TrendingDown,
  "Ganhar massa": Dumbbell,
  "Controlar diabetes": Droplet,
  "Saúde geral": HeartPulse,
  "Performance esportiva": Trophy,
  "Reeducação alimentar": Salad,
}

const NIVEL_ATIVIDADE_ICONS: Record<string, LucideIcon> = {
  Sedentário: Armchair,
  "Levemente ativo": Footprints,
  "Moderadamente ativo": Bike,
  "Muito ativo": Dumbbell,
  "Extremamente ativo": Flame,
}

const PATOLOGIA_ICONS: Record<string, LucideIcon> = {
  Diabetes: Droplet,
  Hipertensão: HeartPulse,
  Hipotireoidismo: Snowflake,
  Hipertireoidismo: Zap,
  "Síndrome do ovário policístico": Stethoscope,
  "Doença celíaca": WheatOff,
  "Colesterol alto": Activity,
}

const RESTRICAO_ICONS: Record<string, LucideIcon> = {
  Lactose: MilkOff,
  Glúten: WheatOff,
  Açúcar: CandyOff,
  "Carne vermelha": Beef,
  "Frutos do mar": FishOff,
}

const ALERGIA_ICONS: Record<string, LucideIcon> = {
  Amendoim: NutOff,
  Leite: MilkOff,
  Ovo: EggOff,
  Soja: BeanOff,
  Trigo: WheatOff,
  "Frutos do mar": FishOff,
}

interface MultiSelectWithCustomProps {
  label: string
  options: readonly string[]
  iconMap?: Record<string, LucideIcon>
  selected: string[]
  onChange: (next: string[]) => void
  customInputValue: string
  onCustomInputChange: (val: string) => void
  customPlaceholder?: string
}

function MultiSelectWithCustom({
  label,
  options,
  iconMap,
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
          const Icon = iconMap?.[option]
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggleOption(option)}
              className={cn(
                "group inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                active
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:border-emerald-700 hover:shadow-lg"
                  : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md hover:shadow-emerald-900/10"
              )}
            >
              {Icon && (
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-transform duration-200 group-hover:scale-110",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              )}
              <span>{option}</span>
              {active && <Check className="h-3.5 w-3.5 shrink-0" />}
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => toggleOption("Nenhum")}
          className={cn(
            "group inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
            isNenhum
              ? "border-slate-700 bg-slate-800 text-white shadow-md hover:bg-slate-900 hover:shadow-lg"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 hover:shadow-md"
          )}
        >
          <span
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-transform duration-200 group-hover:scale-110",
              isNenhum
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
          </span>
          <span>Nenhum</span>
          {isNenhum && <Check className="h-3.5 w-3.5 shrink-0" />}
        </button>
      </div>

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

interface PacienteFormTabsProps {
  values: PacienteFormValues
  onChange: React.Dispatch<React.SetStateAction<PacienteFormValues>>
  activeTab: PacienteTabId
  onTabChange: (tab: PacienteTabId) => void
  showTreatmentStartDate?: boolean
  idPrefix?: string
}

export function PacienteFormTabs({
  values,
  onChange,
  activeTab,
  onTabChange,
  showTreatmentStartDate = false,
  idPrefix = "pac",
}: PacienteFormTabsProps) {
  const updateField = <K extends keyof PacienteFormValues>(
    field: K,
    value: PacienteFormValues[K]
  ) => {
    onChange((prev) => ({ ...prev, [field]: value }))
  }

  const toggleObjetivo = (obj: string) => {
    onChange((prev) => ({
      ...prev,
      objetivos: prev.objetivos.includes(obj)
        ? prev.objetivos.filter((item) => item !== obj)
        : [...prev.objetivos, obj],
    }))
  }

  const idadeCalculada = calcularIdade(values.dataNascimento)
  const imcCalculado = calcularIMC(values.peso, values.altura)

  const tabs: {
    id: PacienteTabId
    label: string
    step: number
    icon: typeof User
  }[] = [
    { id: "pessoal", label: "Pessoal", step: 1, icon: User },
    { id: "clinico", label: "Clínico", step: 2, icon: HeartPulse },
    { id: "habitos", label: "Hábitos", step: 3, icon: Activity },
  ]

  return (
    <div className="space-y-6">
      {/* Seletor das 3 Abas: Pessoal, Clínico e Hábitos */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-2">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl py-3 px-3 sm:px-4 text-xs sm:text-sm font-bold transition-all cursor-pointer",
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "bg-white/70 text-slate-600 hover:bg-white hover:text-emerald-800"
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
        <div className="space-y-6">
          {/* Nome Completo */}
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}_nome`} className="text-sm font-bold">
              Nome completo <span className="text-red-500">*</span>
            </Label>
            <Input
              id={`${idPrefix}_nome`}
              placeholder="Ex: Maria Clara Oliveira"
              value={values.nome}
              onChange={(e) => updateField("nome", e.target.value)}
              required
              className="border-2 border-emerald-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Data de Nascimento + Cálculo Automático da Idade */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor={`${idPrefix}_data_nascimento`}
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
                id={`${idPrefix}_data_nascimento`}
                type="date"
                value={values.dataNascimento}
                onChange={(e) => updateField("dataNascimento", e.target.value)}
                className="border-2 border-emerald-200"
              />
            </div>

            {/* Sexo (seleção única com ícones ilustrativos) */}
            <div className="space-y-2">
              <Label className="text-sm font-bold">Sexo</Label>
              <div className="grid grid-cols-3 gap-2.5">
                {SEXO_OPCOES.map((opcao) => {
                  const active = values.sexo === opcao
                  return (
                    <button
                      key={opcao}
                      type="button"
                      onClick={() => updateField("sexo", active ? "" : opcao)}
                      className={cn(
                        "group flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:border-emerald-700"
                          : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md hover:shadow-emerald-900/10"
                      )}
                    >
                      <GenderFigure
                        sexo={opcao}
                        className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                      />
                      <span>{opcao}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Telefone */}
            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_telefone`}
                className="text-sm font-bold"
              >
                Telefone
              </Label>
              <Input
                id={`${idPrefix}_telefone`}
                type="tel"
                placeholder="(11) 3333-4444"
                value={values.telefone}
                onChange={(e) =>
                  updateField("telefone", formatPhoneBR(e.target.value))
                }
                className="border-2 border-emerald-200"
              />
            </div>

            {/* WhatsApp */}
            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_whatsapp`}
                className="text-sm font-bold"
              >
                WhatsApp
              </Label>
              <Input
                id={`${idPrefix}_whatsapp`}
                type="tel"
                placeholder="(11) 98888-7777"
                value={values.whatsapp}
                onChange={(e) =>
                  updateField("whatsapp", formatPhoneBR(e.target.value))
                }
                className="border-2 border-emerald-200"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_email`}
                className="text-sm font-bold"
              >
                E-mail
              </Label>
              <Input
                id={`${idPrefix}_email`}
                type="email"
                placeholder="paciente@email.com"
                value={values.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="border-2 border-emerald-200"
              />
            </div>
          </div>

          {/* Data de início do tratamento (exibida no cadastro de novo paciente) */}
          {showTreatmentStartDate && (
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-5 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-700">
                    <CalendarPlus className="h-4 w-4" />
                  </div>
                  <div>
                    <Label
                      htmlFor={`${idPrefix}_inicio_tratamento`}
                      className="text-sm font-bold text-slate-900"
                    >
                      Data de início do tratamento
                    </Label>
                    <p className="text-xs text-slate-600">
                      Esta data será registrada automaticamente como a primeira
                      consulta do paciente (incluindo o peso inicial, se
                      preenchido).
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateField("dataInicioTratamento", toLocalISODate())
                  }
                  className="h-9 self-start sm:self-auto rounded-xl border-2 border-emerald-200 bg-white px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-50 shrink-0"
                >
                  Usar data de hoje
                </Button>
              </div>
              <Input
                id={`${idPrefix}_inicio_tratamento`}
                type="date"
                value={values.dataInicioTratamento}
                onChange={(e) =>
                  updateField("dataInicioTratamento", e.target.value)
                }
                className="max-w-xs border-2 border-emerald-200 bg-white"
              />
            </div>
          )}
        </div>
      )}

      {/* ABA 2 — CLÍNICO */}
      {activeTab === "clinico" && (
        <div className="space-y-6">
          {/* Peso, Altura e IMC Automático */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor={`${idPrefix}_peso`} className="text-sm font-bold">
                Peso atual / inicial
              </Label>
              <div className="relative">
                <Input
                  id={`${idPrefix}_peso`}
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Ex: 68.5"
                  value={values.peso}
                  onChange={(e) => updateField("peso", e.target.value)}
                  className="pr-12 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  kg
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_altura`}
                className="text-sm font-bold"
              >
                Altura
              </Label>
              <div className="relative">
                <Input
                  id={`${idPrefix}_altura`}
                  type="number"
                  step="1"
                  min="0"
                  placeholder="Ex: 168"
                  value={values.altura}
                  onChange={(e) => updateField("altura", e.target.value)}
                  className="pr-12 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  cm
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${idPrefix}_imc`} className="text-sm font-bold">
                IMC (calculado automaticamente)
              </Label>
              <Input
                id={`${idPrefix}_imc`}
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

          {/* Objetivo com figuras ilustrativas */}
          <div className="space-y-3 rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5">
            <Label className="text-sm font-bold text-slate-900">
              Objetivo (múltipla escolha)
            </Label>
            <div className="flex flex-wrap gap-2">
              {OBJETIVOS_OPCOES.map((obj) => {
                const active = values.objetivos.includes(obj)
                const Icon = OBJETIVO_ICONS[obj]
                return (
                  <button
                    key={obj}
                    type="button"
                    onClick={() => toggleObjetivo(obj)}
                    className={cn(
                      "group inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:border-emerald-700 hover:shadow-lg"
                        : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md hover:shadow-emerald-900/10"
                    )}
                  >
                    {Icon && (
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-transform duration-200 group-hover:scale-110",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    )}
                    <span>{obj}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                )
              })}
            </div>
            <div className="pt-2">
              <Label
                htmlFor={`${idPrefix}_objetivo_texto`}
                className="text-xs font-semibold text-slate-600 mb-1.5 block"
              >
                Detalhes adicionais sobre o objetivo (texto livre)
              </Label>
              <Input
                id={`${idPrefix}_objetivo_texto`}
                placeholder="Descreva metas específicas ou observações sobre o objetivo..."
                value={values.objetivoTexto}
                onChange={(e) => updateField("objetivoTexto", e.target.value)}
                className="border-2 border-emerald-200 bg-white"
              />
            </div>
          </div>

          {/* Nível de atividade física (cards com ícones escalonados) */}
          <div className="space-y-2.5">
            <Label className="text-sm font-bold text-slate-900">
              Nível de atividade física
            </Label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {NIVEL_ATIVIDADE_OPCOES.map((nivel) => {
                const active = values.nivelAtividade === nivel
                const Icon = NIVEL_ATIVIDADE_ICONS[nivel]
                return (
                  <button
                    key={nivel}
                    type="button"
                    onClick={() =>
                      updateField("nivelAtividade", active ? "" : nivel)
                    }
                    className={cn(
                      "group flex flex-col items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-xs font-semibold transition-all duration-200 ease-out cursor-pointer text-center hover:-translate-y-0.5 active:translate-y-0",
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:border-emerald-700 hover:shadow-lg"
                        : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md hover:shadow-emerald-900/10"
                    )}
                  >
                    {Icon && (
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                    )}
                    <span>{nivel}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Patologias */}
          <MultiSelectWithCustom
            label="Patologias ou condições de saúde"
            options={PATOLOGIAS_OPCOES}
            iconMap={PATOLOGIA_ICONS}
            selected={values.patologias}
            onChange={(next) => updateField("patologias", next)}
            customInputValue={values.patologiaCustom}
            onCustomInputChange={(val) => updateField("patologiaCustom", val)}
            customPlaceholder="Adicionar outra patologia ou condição..."
          />

          {/* Restrições alimentares */}
          <MultiSelectWithCustom
            label="Restrições alimentares"
            options={RESTRICOES_OPCOES}
            iconMap={RESTRICAO_ICONS}
            selected={values.restricoes}
            onChange={(next) => updateField("restricoes", next)}
            customInputValue={values.restricaoCustom}
            onCustomInputChange={(val) => updateField("restricaoCustom", val)}
            customPlaceholder="Adicionar outra restrição alimentar..."
          />

          {/* Alergias alimentares */}
          <MultiSelectWithCustom
            label="Alergias alimentares"
            options={ALERGIAS_OPCOES}
            iconMap={ALERGIA_ICONS}
            selected={values.alergias}
            onChange={(next) => updateField("alergias", next)}
            customInputValue={values.alergiaCustom}
            onCustomInputChange={(val) => updateField("alergiaCustom", val)}
            customPlaceholder="Adicionar outra alergia alimentar..."
          />

          {/* Medicamentos e Suplementos */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_medicamentos`}
                className="text-sm font-bold"
              >
                Medicamentos contínuos
              </Label>
              <textarea
                id={`${idPrefix}_medicamentos`}
                rows={3}
                placeholder="Informe medicamentos de uso contínuo e dosagens..."
                value={values.medicamentos}
                onChange={(e) => updateField("medicamentos", e.target.value)}
                className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_suplementos`}
                className="text-sm font-bold"
              >
                Suplementos em uso
              </Label>
              <textarea
                id={`${idPrefix}_suplementos`}
                rows={3}
                placeholder="Whey protein, creatina, vitaminas, ômega-3..."
                value={values.suplementos}
                onChange={(e) => updateField("suplementos", e.target.value)}
                className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
              />
            </div>
          </div>
        </div>
      )}

      {/* ABA 3 — HÁBITOS */}
      {activeTab === "habitos" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_refeicoes`}
                className="text-sm font-bold"
              >
                Refeições por dia
              </Label>
              <Input
                id={`${idPrefix}_refeicoes`}
                type="number"
                min="1"
                max="15"
                placeholder="Ex: 4"
                value={values.refeicoesPorDia}
                onChange={(e) => updateField("refeicoesPorDia", e.target.value)}
                className="border-2 border-emerald-200"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_horario_acorda`}
                className="text-sm font-bold"
              >
                Horário que acorda
              </Label>
              <div className="relative">
                <Input
                  id={`${idPrefix}_horario_acorda`}
                  type="text"
                  inputMode="numeric"
                  placeholder="Ex: 6 ou 630 → 06:30"
                  value={values.horarioAcorda}
                  onChange={(e) => updateField("horarioAcorda", e.target.value)}
                  onBlur={() => {
                    if (values.horarioAcorda.trim()) {
                      updateField(
                        "horarioAcorda",
                        converterNumeroParaHora(values.horarioAcorda)
                      )
                    }
                  }}
                  className="pr-18 border-2 border-emerald-200"
                />
                {values.horarioAcorda.trim() && (
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                    <Clock className="h-3 w-3" />
                    {converterNumeroParaHora(values.horarioAcorda)}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_horario_dorme`}
                className="text-sm font-bold"
              >
                Horário que dorme
              </Label>
              <div className="relative">
                <Input
                  id={`${idPrefix}_horario_dorme`}
                  type="text"
                  inputMode="numeric"
                  placeholder="Ex: 23 ou 2230 → 22:30"
                  value={values.horarioDorme}
                  onChange={(e) => updateField("horarioDorme", e.target.value)}
                  onBlur={() => {
                    if (values.horarioDorme.trim()) {
                      updateField(
                        "horarioDorme",
                        converterNumeroParaHora(values.horarioDorme)
                      )
                    }
                  }}
                  className="pr-18 border-2 border-emerald-200"
                />
                {values.horarioDorme.trim() && (
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                    <Clock className="h-3 w-3" />
                    {converterNumeroParaHora(values.horarioDorme)}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}_litros_agua`}
                className="text-sm font-bold"
              >
                Água por dia
              </Label>
              <div className="relative">
                <Input
                  id={`${idPrefix}_litros_agua`}
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Ex: 2.5"
                  value={values.litrosAgua}
                  onChange={(e) => updateField("litrosAgua", e.target.value)}
                  className="pr-16 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  litros
                </span>
              </div>
            </div>
          </div>

          {/* Pratica atividade física com ícones ilustrativos */}
          <div className="space-y-4 rounded-2xl border-2 border-emerald-100 bg-emerald-50/20 p-5">
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-900">
                Pratica atividade física?
              </Label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => updateField("praticaAtividade", true)}
                  className={cn(
                    "group inline-flex h-10 w-32 items-center justify-center gap-2 rounded-xl border-2 text-xs font-bold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                    values.praticaAtividade === true
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:border-emerald-700"
                      : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md"
                  )}
                >
                  <Dumbbell className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      praticaAtividade: false,
                      atividadeDescricao: "",
                    }))
                  }
                  className={cn(
                    "group inline-flex h-10 w-32 items-center justify-center gap-2 rounded-xl border-2 text-xs font-bold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                    values.praticaAtividade === false
                      ? "border-slate-700 bg-slate-800 text-white shadow-md hover:bg-slate-900"
                      : "border-emerald-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 hover:shadow-md"
                  )}
                >
                  <Armchair className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                  Não
                </button>
              </div>
            </div>

            {values.praticaAtividade === true && (
              <div className="space-y-2 pt-1">
                <Label
                  htmlFor={`${idPrefix}_atividade_descricao`}
                  className="text-xs font-bold text-emerald-900"
                >
                  Qual atividade e frequência semanal?
                </Label>
                <Input
                  id={`${idPrefix}_atividade_descricao`}
                  placeholder="Ex: Musculação 4x por semana e corrida 2x por semana"
                  value={values.atividadeDescricao}
                  onChange={(e) =>
                    updateField("atividadeDescricao", e.target.value)
                  }
                  className="border-2 border-emerald-200 bg-white"
                />
              </div>
            )}
          </div>

          {/* Observações gerais */}
          <div className="space-y-2">
            <Label
              htmlFor={`${idPrefix}_observacoes`}
              className="text-sm font-bold"
            >
              Observações gerais
            </Label>
            <textarea
              id={`${idPrefix}_observacoes`}
              rows={4}
              placeholder="Anotações adicionais sobre rotina, preferências alimentares ou histórico clínico..."
              value={values.observacoes}
              onChange={(e) => updateField("observacoes", e.target.value)}
              className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
            />
          </div>
        </div>
      )}
    </div>
  )
}
