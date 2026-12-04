import * as React from "react"
import {
  Activity,
  Calendar,
  Gauge,
  Minus,
  Ruler,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
import {
  BodyFatFigure,
  GenderFigure,
  HipFigure,
  ScaleFigure,
  WaistFigure,
} from "@/components/MetricIllustrations"
import type { Consulta, Paciente } from "@/lib/neon"
import { formatDateBR } from "@/lib/pacienteForm"
import { cn } from "@/lib/utils"

interface BodyMeasurementsMapProps {
  paciente: Paciente
  consultas: Consulta[]
  hoveredConsultaId?: string | null
  onHoverConsulta?: (consultaId: string | null) => void
}

type SilhouetteVariant = "feminino" | "masculino"
type HighlightMetric = "peso" | "cintura" | "quadril" | "gordura" | null

interface BodyScales {
  waist: number
  hip: number
  chest: number
}

interface MetricComparisonRow {
  key: "peso" | "cintura" | "quadril" | "gordura" | "imc" | "rcq"
  highlightKey: HighlightMetric
  label: string
  unit: string
  fromVal: number | null
  toVal: number | null
  decimals?: number
  hint?: string
}

function clamp(min: number, max: number, value: number): number {
  return Math.max(min, Math.min(max, value))
}

function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function formatNum(v: number | null, decimals = 1, unit = ""): string {
  if (v === null || !Number.isFinite(v)) return "—"
  const str = v.toFixed(decimals).replace(".", ",")
  return unit ? `${str}${unit}` : str
}

function calcImcNum(peso: number | null, alturaCm: number | null): number | null {
  if (!peso || !alturaCm || peso <= 0 || alturaCm <= 0) return null
  const m = alturaCm / 100
  const val = peso / (m * m)
  return Number.isFinite(val) ? val : null
}

function calcRcqNum(cintura: number | null, quadril: number | null): number | null {
  if (!cintura || !quadril || cintura <= 0 || quadril <= 0) return null
  const val = cintura / quadril
  return Number.isFinite(val) ? val : null
}

function computeBodyScales(
  isFemale: boolean,
  peso: number | null,
  alturaCm: number | null,
  cintura: number | null,
  quadril: number | null
): BodyScales {
  const imc = calcImcNum(peso, alturaCm)
  const imcScale = imc !== null ? clamp(0.82, 1.38, 0.78 + (imc - 16) * 0.025) : 1

  const waistRef = isFemale ? 74 : 84
  const hipRef = isFemale ? 98 : 96

  const waist =
    cintura !== null && cintura > 0
      ? clamp(0.75, 1.48, cintura / waistRef)
      : imcScale

  const hip =
    quadril !== null && quadril > 0
      ? clamp(0.78, 1.44, quadril / hipRef)
      : clamp(0.82, 1.34, imcScale)

  const chest = clamp(
    0.84,
    1.34,
    imcScale * 0.65 + waist * 0.35
  )

  return { waist, hip, chest }
}

function buildDynamicBodyPath(isFemale: boolean, scales: BodyScales): string {
  const cx = 140
  const shW = (isFemale ? 27 : 33) * (1 + (scales.chest - 1) * 0.42)
  const chW = (isFemale ? 24 : 28) * scales.chest
  const waW = (isFemale ? 18 : 23) * scales.waist
  const hiW = (isFemale ? 30 : 26) * scales.hip
  const thW = (isFemale ? 25 : 23) * (1 + (scales.hip - 1) * 0.6)

  const armOuter = Math.max(shW + 14, chW + 13)
  const armInner = chW + 3

  return `M ${cx - 7} 65
     L ${cx - 7} 76
     C ${cx - shW * 0.7} 79, ${cx - shW} 85, ${cx - armOuter + 3} 99
     C ${cx - armOuter - 2} 116, ${cx - armOuter - 4} 148, ${cx - armOuter - 5} 176
     C ${cx - armOuter - 5} 184, ${cx - armOuter + 4} 185, ${cx - armOuter + 7} 176
     C ${cx - armOuter + 10} 154, ${cx - armInner - 3} 134, ${cx - chW} 114
     C ${cx - chW} 130, ${cx - waW} 144, ${cx - waW} 156
     C ${cx - waW} 170, ${cx - hiW} 182, ${cx - hiW} 198
     C ${cx - thW} 224, ${cx - 24} 258, ${cx - 22} 292
     C ${cx - 21} 318, ${cx - 21} 340, ${cx - 21} 355
     C ${cx - 21} 363, ${cx - 9} 363, ${cx - 7} 354
     C ${cx - 5} 326, ${cx - 3} 288, ${cx - 2} 238
     L ${cx} 222
     L ${cx + 2} 238
     C ${cx + 3} 288, ${cx + 5} 326, ${cx + 7} 354
     C ${cx + 9} 363, ${cx + 21} 363, ${cx + 21} 355
     C ${cx + 21} 340, ${cx + 21} 318, ${cx + 22} 292
     C ${cx + 24} 258, ${cx + thW} 224, ${cx + hiW} 198
     C ${cx + hiW} 182, ${cx + waW} 170, ${cx + waW} 156
     C ${cx + waW} 144, ${cx + chW} 130, ${cx + chW} 114
     C ${cx + armInner + 3} 134, ${cx + armOuter - 10} 154, ${cx + armOuter - 7} 176
     C ${cx + armOuter - 4} 185, ${cx + armOuter + 5} 184, ${cx + armOuter + 5} 176
     C ${cx + armOuter + 4} 148, ${cx + armOuter + 2} 116, ${cx + armOuter - 3} 99
     C ${cx + shW} 85, ${cx + shW * 0.7} 79, ${cx + 7} 76
     L ${cx + 7} 65 Z`
}

function formatDeltaBadge(
  fromVal: number | null,
  toVal: number | null,
  unit: string,
  decimals = 1
) {
  if (fromVal === null || toVal === null) {
    return (
      <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
        —
      </span>
    )
  }

  const diff = toVal - fromVal
  const absDiff = Math.abs(diff)
  const threshold = decimals >= 2 ? 0.005 : 0.05

  if (absDiff < threshold) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600">
        <Minus className="h-3 w-3" />
        0{decimals > 0 ? `,${"0".repeat(decimals)}` : ""}
        {unit}
      </span>
    )
  }

  const isDown = diff < 0
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors",
        isDown
          ? "border-emerald-300 bg-emerald-600 text-white shadow-2xs"
          : "border-amber-300 bg-amber-50 text-amber-800"
      )}
    >
      {isDown ? (
        <TrendingDown className="h-3 w-3" />
      ) : (
        <TrendingUp className="h-3 w-3" />
      )}
      {diff > 0 ? "+" : ""}
      {diff.toFixed(decimals).replace(".", ",")}
      {unit}
    </span>
  )
}

function BodySilhouetteSVG({
  variant,
  alturaCm,
  pesoAtual,
  cinturaAtual,
  quadrilAtual,
  gorduraAtual,
  pesoDelta,
  cinturaDelta,
  quadrilDelta,
  gorduraDelta,
  currentScales,
  baselineScales,
  showBaselineGhost,
  highlighted,
  onHover,
}: {
  variant: SilhouetteVariant
  alturaCm: number | null
  pesoAtual: number | null
  cinturaAtual: number | null
  quadrilAtual: number | null
  gorduraAtual: number | null
  pesoDelta: number | null
  cinturaDelta: number | null
  quadrilDelta: number | null
  gorduraDelta: number | null
  currentScales: BodyScales
  baselineScales: BodyScales
  showBaselineGhost: boolean
  highlighted: HighlightMetric
  onHover: (metric: HighlightMetric) => void
}) {
  const alturaFormatada =
    alturaCm && alturaCm > 0
      ? `${(alturaCm / 100).toFixed(2).replace(".", ",")} m`
      : "—"

  const formatShortDelta = (d: number | null, unit: string) => {
    if (d === null || Math.abs(d) < 0.05) return ""
    return ` (${d > 0 ? "+" : ""}${d.toFixed(1).replace(".", ",")}${unit})`
  }

  const isFemale = variant === "feminino"
  const cx = 140
  const yPeso = 74
  const yGordura = 115
  const yCintura = 156
  const yQuadril = 196

  const chW = (isFemale ? 24 : 28) * currentScales.chest
  const waW = (isFemale ? 18 : 23) * currentScales.waist
  const hiW = (isFemale ? 30 : 26) * currentScales.hip

  const currentPath = buildDynamicBodyPath(isFemale, currentScales)
  const baselinePath = buildDynamicBodyPath(isFemale, baselineScales)

  return (
    <svg
      viewBox="0 0 388 394"
      className="w-full max-w-[388px] mx-auto h-auto select-none"
      role="img"
      aria-label="Mapa corporal dinâmico com medidas de altura, peso, cintura, quadril e percentual de gordura"
    >
      <defs>
        <linearGradient id="bodyFillGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ecfdf5" />
          <stop offset="55%" stopColor="#d1fae5" />
          <stop offset="100%" stopColor="#a7f3d0" />
        </linearGradient>
      </defs>

      {/* Régua vertical tracejada de ALTURA à esquerda */}
      <g>
        <line
          x1="44"
          y1="26"
          x2="44"
          y2="364"
          stroke="#059669"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        <line x1="36" y1="26" x2="52" y2="26" stroke="#059669" strokeWidth="2.5" />
        <line x1="36" y1="364" x2="52" y2="364" stroke="#059669" strokeWidth="2.5" />

        <rect
          x="4"
          y="174"
          width="80"
          height="38"
          rx="10"
          fill="#ffffff"
          stroke="#6ee7b7"
          strokeWidth="1.75"
        />
        <text
          x="44"
          y="191"
          textAnchor="middle"
          className="fill-emerald-900 text-[11px] font-extrabold"
        >
          {alturaFormatada}
        </text>
        <text
          x="44"
          y="204"
          textAnchor="middle"
          className="fill-slate-500 text-[9px] font-semibold"
        >
          de altura
        </text>
      </g>

      {/* Contorno Fantasma da 1ª Consulta (tracejado) para comparação visual imediata */}
      {showBaselineGhost && (
        <g opacity="0.48">
          <ellipse
            cx={cx}
            cy="46"
            rx="16"
            ry="20"
            fill="none"
            stroke="#64748b"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <path
            d={baselinePath}
            fill="none"
            stroke="#64748b"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Silhueta Anatômica Dinâmica da Consulta em Foco */}
      <g>
        <ellipse
          cx={cx}
          cy="46"
          rx="16"
          ry="20"
          fill="url(#bodyFillGrad)"
          stroke="#047857"
          strokeWidth="2.2"
        />
        <path
          d={currentPath}
          fill="url(#bodyFillGrad)"
          fillOpacity="0.82"
          stroke="#047857"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line
          x1={cx}
          y1="82"
          x2={cx}
          y2="214"
          stroke="#34d399"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.55"
        />
      </g>

      {/* 1. PESO */}
      <g
        onMouseEnter={() => onHover("peso")}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer"
      >
        <line
          x1={cx + 18}
          y1={yPeso}
          x2="220"
          y2={yPeso}
          stroke={highlighted === "peso" ? "#059669" : "#10b981"}
          strokeWidth={highlighted === "peso" ? "2.6" : "1.8"}
          strokeDasharray="5 3"
        />
        <circle
          cx={cx + 18}
          cy={yPeso}
          r={highlighted === "peso" ? "5" : "4"}
          fill="#059669"
        />
        <rect
          x="222"
          y={yPeso - 20}
          width="160"
          height="40"
          rx="10"
          fill={highlighted === "peso" ? "#ecfdf5" : "#ffffff"}
          stroke={highlighted === "peso" ? "#059669" : "#a7f3d0"}
          strokeWidth={highlighted === "peso" ? "2.2" : "1.6"}
        />
        <text
          x="232"
          y={yPeso - 5}
          className="fill-emerald-700 text-[9.5px] font-bold uppercase tracking-wider"
        >
          Peso na data
        </text>
        <text
          x="232"
          y={yPeso + 11}
          className="fill-slate-900 text-[12px] font-extrabold"
        >
          {formatNum(pesoAtual, 1, " kg")}
          <tspan className="fill-emerald-700 text-[10px] font-bold">
            {formatShortDelta(pesoDelta, " kg")}
          </tspan>
        </text>
      </g>

      {/* 2. % DE GORDURA */}
      <g
        onMouseEnter={() => onHover("gordura")}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer"
      >
        <line
          x1={cx - chW}
          y1={yGordura}
          x2={cx + chW}
          y2={yGordura}
          stroke={highlighted === "gordura" ? "#059669" : "#0d9488"}
          strokeWidth={highlighted === "gordura" ? "2.8" : "2"}
          strokeDasharray="4 3"
        />
        <line
          x1={cx + chW}
          y1={yGordura}
          x2="220"
          y2={yGordura}
          stroke={highlighted === "gordura" ? "#059669" : "#14b8a6"}
          strokeWidth={highlighted === "gordura" ? "2.5" : "1.6"}
          strokeDasharray="5 3"
        />
        <circle
          cx={cx + chW}
          cy={yGordura}
          r={highlighted === "gordura" ? "5" : "4"}
          fill="#0d9488"
        />
        <rect
          x="222"
          y={yGordura - 20}
          width="160"
          height="40"
          rx="10"
          fill={highlighted === "gordura" ? "#f0fdfa" : "#ffffff"}
          stroke={highlighted === "gordura" ? "#0d9488" : "#99f6e4"}
          strokeWidth={highlighted === "gordura" ? "2.2" : "1.6"}
        />
        <text
          x="232"
          y={yGordura - 5}
          className="fill-teal-700 text-[9.5px] font-bold uppercase tracking-wider"
        >
          % de Gordura
        </text>
        <text
          x="232"
          y={yGordura + 11}
          className="fill-slate-900 text-[12px] font-extrabold"
        >
          {formatNum(gorduraAtual, 1, "%")}
          <tspan className="fill-teal-700 text-[10px] font-bold">
            {formatShortDelta(gorduraDelta, "%")}
          </tspan>
        </text>
      </g>

      {/* 3. CINTURA */}
      <g
        onMouseEnter={() => onHover("cintura")}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer"
      >
        <line
          x1={cx - waW}
          y1={yCintura}
          x2={cx + waW}
          y2={yCintura}
          stroke={highlighted === "cintura" ? "#047857" : "#059669"}
          strokeWidth={highlighted === "cintura" ? "3.2" : "2.4"}
          strokeDasharray="4 3"
        />
        <line
          x1={cx + waW}
          y1={yCintura}
          x2="220"
          y2={yCintura}
          stroke={highlighted === "cintura" ? "#047857" : "#059669"}
          strokeWidth={highlighted === "cintura" ? "2.6" : "1.8"}
          strokeDasharray="5 3"
        />
        <circle
          cx={cx + waW}
          cy={yCintura}
          r={highlighted === "cintura" ? "5.5" : "4.2"}
          fill="#059669"
        />
        <rect
          x="222"
          y={yCintura - 20}
          width="160"
          height="40"
          rx="10"
          fill={highlighted === "cintura" ? "#ecfdf5" : "#ffffff"}
          stroke={highlighted === "cintura" ? "#059669" : "#6ee7b7"}
          strokeWidth={highlighted === "cintura" ? "2.4" : "1.8"}
        />
        <text
          x="232"
          y={yCintura - 5}
          className="fill-emerald-700 text-[9.5px] font-bold uppercase tracking-wider"
        >
          Cintura
        </text>
        <text
          x="232"
          y={yCintura + 11}
          className="fill-slate-900 text-[12px] font-extrabold"
        >
          {formatNum(cinturaAtual, 1, " cm")}
          <tspan className="fill-emerald-700 text-[10px] font-bold">
            {formatShortDelta(cinturaDelta, " cm")}
          </tspan>
        </text>
      </g>

      {/* 4. QUADRIL */}
      <g
        onMouseEnter={() => onHover("quadril")}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer"
      >
        <line
          x1={cx - hiW}
          y1={yQuadril}
          x2={cx + hiW}
          y2={yQuadril}
          stroke={highlighted === "quadril" ? "#047857" : "#10b981"}
          strokeWidth={highlighted === "quadril" ? "3.2" : "2.4"}
          strokeDasharray="4 3"
        />
        <line
          x1={cx + hiW}
          y1={yQuadril}
          x2="220"
          y2={yQuadril}
          stroke={highlighted === "quadril" ? "#047857" : "#10b981"}
          strokeWidth={highlighted === "quadril" ? "2.6" : "1.8"}
          strokeDasharray="5 3"
        />
        <circle
          cx={cx + hiW}
          cy={yQuadril}
          r={highlighted === "quadril" ? "5.5" : "4.2"}
          fill="#10b981"
        />
        <rect
          x="222"
          y={yQuadril - 20}
          width="160"
          height="40"
          rx="10"
          fill={highlighted === "quadril" ? "#ecfdf5" : "#ffffff"}
          stroke={highlighted === "quadril" ? "#059669" : "#6ee7b7"}
          strokeWidth={highlighted === "quadril" ? "2.4" : "1.8"}
        />
        <text
          x="232"
          y={yQuadril - 5}
          className="fill-emerald-700 text-[9.5px] font-bold uppercase tracking-wider"
        >
          Quadril
        </text>
        <text
          x="232"
          y={yQuadril + 11}
          className="fill-slate-900 text-[12px] font-extrabold"
        >
          {formatNum(quadrilAtual, 1, " cm")}
          <tspan className="fill-emerald-700 text-[10px] font-bold">
            {formatShortDelta(quadrilDelta, " cm")}
          </tspan>
        </text>
      </g>

      {/* Legenda de contorno inicial vs data selecionada */}
      <text
        x="194"
        y="386"
        textAnchor="middle"
        className="fill-slate-500 text-[10px] font-medium"
      >
        {showBaselineGhost
          ? "Tracejado cinza: 1ª consulta • Contorno verde: data em foco"
          : "Passe o mouse sobre as datas para ver a silhueta mudar"}
      </text>
    </svg>
  )
}

export function BodyMeasurementsMap({
  paciente,
  consultas,
  hoveredConsultaId = null,
  onHoverConsulta,
}: BodyMeasurementsMapProps) {
  const defaultVariant: SilhouetteVariant =
    paciente.sexo === "Masculino" ? "masculino" : "feminino"

  const [variant, setVariant] = React.useState<SilhouetteVariant>(defaultVariant)
  const [highlighted, setHighlighted] = React.useState<HighlightMetric>(null)

  // Ordenar consultas cronologicamente (mais antiga -> mais recente)
  const sortedAsc = React.useMemo(() => {
    return [...consultas].sort((a, b) => {
      const cmp = (a.data_consulta ?? "").localeCompare(b.data_consulta ?? "")
      if (cmp !== 0) return cmp
      return (a.created_at ?? "").localeCompare(b.created_at ?? "")
    })
  }, [consultas])

  const [pinnedConsultaId, setPinnedConsultaId] = React.useState<string | null>(
    null
  )
  const [localHoveredId, setLocalHoveredId] = React.useState<string | null>(
    null
  )

  // Prioridade da data exibida: hover local > hover no gráfico acima > data clicada > mais recente
  const activeToId =
    localHoveredId ??
    hoveredConsultaId ??
    pinnedConsultaId ??
    sortedAsc[sortedAsc.length - 1]?.id ??
    null

  const baselineConsulta = sortedAsc[0] ?? null
  const activeConsulta =
    sortedAsc.find((c) => c.id === activeToId) ??
    sortedAsc[sortedAsc.length - 1] ??
    null

  const alturaCm = toNumber(paciente.altura)
  const isFemale = variant === "feminino"

  const isComparingDifferentDates = Boolean(
    baselineConsulta &&
      activeConsulta &&
      baselineConsulta.id !== activeConsulta.id
  )

  const fromPeso = isComparingDifferentDates
    ? toNumber(baselineConsulta?.peso)
    : toNumber(paciente.peso_inicial)
  const toPeso =
    toNumber(activeConsulta?.peso) ?? toNumber(paciente.peso_inicial)

  const fromCintura = isComparingDifferentDates
    ? toNumber(baselineConsulta?.cintura)
    : null
  const toCintura = toNumber(activeConsulta?.cintura)

  const fromQuadril = isComparingDifferentDates
    ? toNumber(baselineConsulta?.quadril)
    : null
  const toQuadril = toNumber(activeConsulta?.quadril)

  const fromGordura = isComparingDifferentDates
    ? toNumber(baselineConsulta?.percentual_gordura)
    : null
  const toGordura = toNumber(activeConsulta?.percentual_gordura)

  const fromImc = calcImcNum(fromPeso, alturaCm)
  const toImc = calcImcNum(toPeso, alturaCm)

  const fromRcq = calcRcqNum(fromCintura, fromQuadril)
  const toRcq = calcRcqNum(toCintura, toQuadril)

  const baselineScales = computeBodyScales(
    isFemale,
    toNumber(baselineConsulta?.peso) ?? toNumber(paciente.peso_inicial),
    alturaCm,
    toNumber(baselineConsulta?.cintura),
    toNumber(baselineConsulta?.quadril)
  )

  const currentScales = computeBodyScales(
    isFemale,
    toPeso,
    alturaCm,
    toCintura,
    toQuadril
  )

  const deltaOf = (a: number | null, b: number | null) =>
    a !== null && b !== null ? b - a : null

  const rows: MetricComparisonRow[] = [
    {
      key: "peso",
      highlightKey: "peso",
      label: "Peso corporal",
      unit: " kg",
      fromVal: isComparingDifferentDates ? fromPeso : null,
      toVal: toPeso,
      decimals: 1,
    },
    {
      key: "cintura",
      highlightKey: "cintura",
      label: "Cintura",
      unit: " cm",
      fromVal: fromCintura,
      toVal: toCintura,
      decimals: 1,
    },
    {
      key: "quadril",
      highlightKey: "quadril",
      label: "Quadril",
      unit: " cm",
      fromVal: fromQuadril,
      toVal: toQuadril,
      decimals: 1,
    },
    {
      key: "gordura",
      highlightKey: "gordura",
      label: "% de Gordura",
      unit: "%",
      fromVal: fromGordura,
      toVal: toGordura,
      decimals: 1,
    },
    {
      key: "imc",
      highlightKey: "peso",
      label: "IMC",
      unit: "",
      fromVal: isComparingDifferentDates ? fromImc : null,
      toVal: toImc,
      decimals: 1,
      hint: "kg/m²",
    },
    {
      key: "rcq",
      highlightKey: "cintura",
      label: "Relação Cintura/Quadril",
      unit: "",
      fromVal: fromRcq,
      toVal: toRcq,
      decimals: 2,
      hint: "RCQ",
    },
  ]

  const handleDateEnter = (id: string) => {
    setLocalHoveredId(id)
    onHoverConsulta?.(id)
  }

  const handleDateLeave = () => {
    setLocalHoveredId(null)
    onHoverConsulta?.(null)
  }

  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/40 via-white to-white p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 border-b border-emerald-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-100 text-emerald-700">
            <Ruler className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
              Ficha Corporal — Peso &amp; Variação de Medidas
            </h3>
            <p className="text-xs text-slate-500">
              Passe o mouse sobre as datas abaixo (ou no gráfico acima) para ver
              a silhueta e as medidas mudarem em tempo real
            </p>
          </div>
        </div>

        {/* Seletor visual de silhueta (Feminino / Masculino) */}
        <div className="inline-flex self-start sm:self-auto rounded-xl border-2 border-emerald-200 bg-emerald-50/50 p-1 gap-1">
          <button
            type="button"
            onClick={() => setVariant("feminino")}
            className={cn(
              "group inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
              variant === "feminino"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700"
                : "text-slate-600 hover:bg-white hover:text-emerald-800 hover:shadow-2xs"
            )}
          >
            <GenderFigure
              sexo="Feminino"
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110"
            />
            Feminino
          </button>
          <button
            type="button"
            onClick={() => setVariant("masculino")}
            className={cn(
              "group inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
              variant === "masculino"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700"
                : "text-slate-600 hover:bg-white hover:text-emerald-800 hover:shadow-2xs"
            )}
          >
            <GenderFigure
              sexo="Masculino"
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110"
            />
            Masculino
          </button>
        </div>
      </div>

      {/* Corpo principal: Silhueta Dinâmica à esquerda + Datas Interativas & Ficha à direita */}
      <div className="grid grid-cols-1 gap-6 pt-5 lg:grid-cols-12 lg:items-center">
        {/* Coluna Esquerda: Mapa Corporal SVG Dinâmico */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-emerald-100 bg-white p-3 sm:p-4 space-y-2">
          {activeConsulta && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                Visualizando: {formatDateBR(activeConsulta.data_consulta)}
              </span>
              {baselineConsulta?.id === activeConsulta.id &&
                sortedAsc.length > 1 && (
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    1ª consulta
                  </span>
                )}
            </div>
          )}

          <BodySilhouetteSVG
            variant={variant}
            alturaCm={alturaCm}
            pesoAtual={toPeso}
            cinturaAtual={toCintura}
            quadrilAtual={toQuadril}
            gorduraAtual={toGordura}
            pesoDelta={isComparingDifferentDates ? deltaOf(fromPeso, toPeso) : null}
            cinturaDelta={deltaOf(fromCintura, toCintura)}
            quadrilDelta={deltaOf(fromQuadril, toQuadril)}
            gorduraDelta={deltaOf(fromGordura, toGordura)}
            currentScales={currentScales}
            baselineScales={baselineScales}
            showBaselineGhost={isComparingDifferentDates}
            highlighted={highlighted}
            onHover={setHighlighted}
          />
        </div>

        {/* Coluna Direita: Linha do Tempo Interativa em Hover + Ficha de Medidas */}
        <div className="lg:col-span-7 space-y-4">
          {sortedAsc.length >= 1 ? (
            <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <Activity className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Datas das consultas (passe o mouse para comparar com a 1ª):
                  </span>
                </span>
                {pinnedConsultaId && (
                  <button
                    type="button"
                    onClick={() => setPinnedConsultaId(null)}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Voltar para mais recente
                  </button>
                )}
              </div>

              <div
                className="flex flex-wrap gap-2"
                onMouseLeave={handleDateLeave}
              >
                {sortedAsc.map((c, idx) => {
                  const isActive = activeConsulta?.id === c.id
                  const isFirst = idx === 0
                  const isLast = idx === sortedAsc.length - 1
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onMouseEnter={() => handleDateEnter(c.id)}
                      onFocus={() => handleDateEnter(c.id)}
                      onClick={() => setPinnedConsultaId(c.id)}
                      className={cn(
                        "group inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                        isActive
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                          : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-sm"
                      )}
                    >
                      <Calendar
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110",
                          isActive ? "text-white" : "text-emerald-600"
                        )}
                      />
                      <span>{formatDateBR(c.data_consulta)}</span>
                      {isFirst && (
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[10px] font-extrabold",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-emerald-100 text-emerald-800"
                          )}
                        >
                          1ª
                        </span>
                      )}
                      {isLast && sortedAsc.length > 1 && (
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[10px] font-extrabold",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-slate-100 text-slate-700"
                          )}
                        >
                          Atual
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/40 px-4 py-3 text-xs text-slate-600">
              <Scale className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Nenhuma consulta registrada ainda. As medidas preenchidas nas
                consultas aparecerão automaticamente nesta ficha.
              </span>
            </div>
          )}

          {/* Tabela estilo Ficha de Medidas */}
          <div className="overflow-hidden rounded-2xl border-2 border-emerald-100 bg-white">
            <div className="grid grid-cols-12 gap-2 border-b-2 border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <span className="col-span-5">Medida</span>
              <span className="col-span-2 text-right">
                {baselineConsulta
                  ? formatDateBR(baselineConsulta.data_consulta).slice(0, 5)
                  : "Inicial"}
              </span>
              <span className="col-span-2 text-right">
                {activeConsulta
                  ? formatDateBR(activeConsulta.data_consulta).slice(0, 5)
                  : "Atual"}
              </span>
              <span className="col-span-3 text-right">Variação</span>
            </div>

            <ul className="divide-y divide-emerald-100/80">
              {rows.map((row) => {
                const isActive =
                  highlighted !== null && highlighted === row.highlightKey
                return (
                  <li
                    key={row.key}
                    onMouseEnter={() => setHighlighted(row.highlightKey)}
                    onMouseLeave={() => setHighlighted(null)}
                    className={cn(
                      "grid grid-cols-12 items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-default",
                      isActive ? "bg-emerald-50/80" : "hover:bg-emerald-50/40"
                    )}
                  >
                    <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors",
                          isActive
                            ? "border-emerald-500 bg-emerald-600 text-white"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        )}
                      >
                        {row.key === "peso" ? (
                          <ScaleFigure className="h-4 w-4" active={isActive} />
                        ) : row.key === "cintura" ? (
                          <WaistFigure className="h-4 w-4" active={isActive} />
                        ) : row.key === "quadril" ? (
                          <HipFigure className="h-4 w-4" active={isActive} />
                        ) : row.key === "gordura" ? (
                          <BodyFatFigure
                            className="h-4 w-4"
                            active={isActive}
                          />
                        ) : row.key === "imc" ? (
                          <Gauge className="h-4 w-4" />
                        ) : (
                          <Ruler className="h-4 w-4" />
                        )}
                      </span>
                      <span className="truncate font-bold text-slate-800">
                        {row.label}
                      </span>
                      {row.hint && (
                        <span className="hidden sm:inline text-[10px] font-semibold text-slate-400">
                          ({row.hint})
                        </span>
                      )}
                    </div>

                    <div className="col-span-2 text-right font-semibold text-slate-500">
                      {formatNum(row.fromVal, row.decimals, row.unit)}
                    </div>

                    <div className="col-span-2 text-right font-extrabold text-slate-900">
                      {formatNum(row.toVal, row.decimals, row.unit)}
                    </div>

                    <div className="col-span-3 flex justify-end">
                      {formatDeltaBadge(
                        row.fromVal,
                        row.toVal,
                        row.unit,
                        row.decimals
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
