import * as React from "react"
import { Minus, TrendingDown, TrendingUp } from "lucide-react"
import { MeasurementFigure } from "@/components/MetricIllustrations"
import type { Consulta } from "@/lib/neon"
import { formatDateBR, formatDateShortBR } from "@/lib/pacienteForm"
import { cn } from "@/lib/utils"

interface WeightEvolutionChartProps {
  consultas: Consulta[]
  hoveredConsultaId?: string | null
  onHoverConsulta?: (consultaId: string | null) => void
}

type MetricKey = "peso" | "cintura" | "quadril" | "percentual_gordura"

interface MetricConfig {
  key: MetricKey
  label: string
  shortLabel: string
  unit: string
  title: string
  description: string
  emptyMetricText: string
}

const METRICS: MetricConfig[] = [
  {
    key: "peso",
    label: "Peso (kg)",
    shortLabel: "Peso",
    unit: "kg",
    title: "Evolução de Peso",
    description: "Acompanha o peso corporal total em quilogramas",
    emptyMetricText: "Nenhuma consulta com peso registrado ainda",
  },
  {
    key: "cintura",
    label: "Cintura (cm)",
    shortLabel: "Cintura",
    unit: "cm",
    title: "Evolução de Cintura",
    description: "Medida da circunferência abdominal em centímetros",
    emptyMetricText: "Nenhuma consulta com cintura registrada ainda",
  },
  {
    key: "quadril",
    label: "Quadril (cm)",
    shortLabel: "Quadril",
    unit: "cm",
    title: "Evolução de Quadril",
    description: "Medida da circunferência do quadril em centímetros",
    emptyMetricText: "Nenhuma consulta com quadril registrado ainda",
  },
  {
    key: "percentual_gordura",
    label: "% Gordura",
    shortLabel: "% Gordura",
    unit: "%",
    title: "Evolução do % de Gordura",
    description: "Percentual estimado de gordura corporal",
    emptyMetricText: "Nenhuma consulta com % de gordura registrado ainda",
  },
]

interface ChartPoint {
  id: string
  data: string
  value: number
  peso: number | null
  cintura: number | null
  quadril: number | null
  percentualGordura: number | null
  delta: number | null
}

function formatMetricVal(value: number, unit: string): string {
  const num = value.toFixed(1).replace(".", ",")
  return unit === "%" ? `${num}%` : `${num} ${unit}`
}

export function WeightEvolutionChart({
  consultas,
  hoveredConsultaId = null,
  onHoverConsulta,
}: WeightEvolutionChartProps) {
  const [selectedMetric, setSelectedMetric] = React.useState<MetricKey>("peso")
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)

  const metricConfig =
    METRICS.find((m) => m.key === selectedMetric) ?? METRICS[0]

  const points = React.useMemo<ChartPoint[]>(() => {
    const sortedAsc = [...consultas]
      .filter((c) => {
        const raw = c[selectedMetric]
        return raw !== null && raw !== undefined && Number.isFinite(Number(raw))
      })
      .sort((a, b) => {
        const cmpDate = (a.data_consulta ?? "").localeCompare(
          b.data_consulta ?? ""
        )
        if (cmpDate !== 0) return cmpDate
        return (a.created_at ?? "").localeCompare(b.created_at ?? "")
      })

    return sortedAsc.map((c, idx) => {
      const val = Number(c[selectedMetric])
      const prevVal = idx > 0 ? Number(sortedAsc[idx - 1][selectedMetric]) : null
      return {
        id: c.id,
        data: c.data_consulta,
        value: val,
        peso: c.peso !== null && c.peso !== undefined ? Number(c.peso) : null,
        cintura:
          c.cintura !== null && c.cintura !== undefined
            ? Number(c.cintura)
            : null,
        quadril:
          c.quadril !== null && c.quadril !== undefined
            ? Number(c.quadril)
            : null,
        percentualGordura:
          c.percentual_gordura !== null && c.percentual_gordura !== undefined
            ? Number(c.percentual_gordura)
            : null,
        delta: prevVal !== null ? val - prevVal : null,
      }
    })
  }, [consultas, selectedMetric])

  const firstVal = points.length > 0 ? points[0].value : null
  const latestVal = points.length > 0 ? points[points.length - 1].value : null
  const totalVariation =
    firstVal !== null && latestVal !== null && points.length > 1
      ? latestVal - firstVal
      : null

  const width = 760
  const height = 270
  const padLeft = 58
  const padRight = 32
  const padTop = 32
  const padBottom = 46
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const { minY, maxY, yTicks } = React.useMemo(() => {
    if (points.length === 0) {
      return { minY: 50, maxY: 80, yTicks: [50, 60, 70, 80] }
    }
    const vals = points.map((p) => p.value)
    const rawMin = Math.min(...vals)
    const rawMax = Math.max(...vals)
    const spread = rawMax - rawMin

    const padding = spread < 1 ? 2 : Math.max(1.5, spread * 0.22)
    const computedMin = Math.max(0, Math.floor((rawMin - padding) * 2) / 2)
    const computedMax = Math.ceil((rawMax + padding) * 2) / 2
    const safeMax = computedMax <= computedMin ? computedMin + 4 : computedMax

    const steps = 4
    const ticks: number[] = []
    for (let i = 0; i <= steps; i++) {
      ticks.push(computedMin + ((safeMax - computedMin) / steps) * i)
    }

    return { minY: computedMin, maxY: safeMax, yTicks: ticks }
  }, [points])

  const getX = (index: number) => {
    if (points.length <= 1) return padLeft + plotW / 2
    return padLeft + (index / (points.length - 1)) * plotW
  }

  const getY = (val: number) => {
    const ratio = (val - minY) / (maxY - minY || 1)
    return padTop + plotH - ratio * plotH
  }

  const linePath = React.useMemo(() => {
    if (points.length === 0) return ""
    return points
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(p.value).toFixed(1)}`
      )
      .join(" ")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, minY, maxY])

  const areaPath = React.useMemo(() => {
    if (points.length < 2) return ""
    const baseline = (padTop + plotH).toFixed(1)
    const firstX = getX(0).toFixed(1)
    const lastX = getX(points.length - 1).toFixed(1)
    return `${linePath} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linePath, points.length])

  const effectiveHoveredIndex = React.useMemo(() => {
    if (hoveredIndex !== null) return hoveredIndex
    if (!hoveredConsultaId) return null
    const found = points.findIndex((p) => p.id === hoveredConsultaId)
    return found >= 0 ? found : null
  }, [hoveredIndex, hoveredConsultaId, points])

  const activePoint =
    effectiveHoveredIndex !== null && points[effectiveHoveredIndex]
      ? points[effectiveHoveredIndex]
      : null

  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-50/50 via-white to-white p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho do Gráfico + Seletor de Métricas + KPIs */}
      <div className="flex flex-col gap-4 pb-5 border-b border-emerald-100">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-100 text-emerald-700">
              <MeasurementFigure
                metric={selectedMetric}
                className="h-7 w-7"
                active
              />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                {metricConfig.title}
              </h3>
              <p className="text-xs text-slate-500">
                Acompanhamento cronológico ao longo das consultas
              </p>
            </div>
          </div>

          {points.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {firstVal !== null && (
                <div className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs">
                  <span className="text-slate-500 font-medium">Inicial: </span>
                  <span className="font-bold text-slate-900">
                    {formatMetricVal(firstVal, metricConfig.unit)}
                  </span>
                </div>
              )}
              {latestVal !== null && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs">
                  <span className="text-emerald-700 font-medium">Atual: </span>
                  <span className="font-extrabold text-emerald-900">
                    {formatMetricVal(latestVal, metricConfig.unit)}
                  </span>
                </div>
              )}
              {totalVariation !== null && (
                <div
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    totalVariation < 0
                      ? "border-emerald-300 bg-emerald-600 text-white"
                      : totalVariation > 0
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {totalVariation < 0 ? (
                    <TrendingDown className="h-3.5 w-3.5" />
                  ) : totalVariation > 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <Minus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {totalVariation > 0 ? "+" : ""}
                    {formatMetricVal(totalVariation, metricConfig.unit)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pills ilustrativos com efeito hover + card ilustrativo flutuante */}
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          {METRICS.map((m) => {
            const active = selectedMetric === m.key
            return (
              <div key={m.key} className="group relative">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMetric(m.key)
                    setHoveredIndex(null)
                  }}
                  className={cn(
                    "w-full sm:w-auto inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 hover:border-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30"
                      : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md hover:shadow-emerald-900/10"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100"
                    )}
                  >
                    <MeasurementFigure
                      metric={m.key}
                      className="h-4 w-4"
                      active={active}
                    />
                  </span>
                  <span>{m.label}</span>
                </button>

                {/* Preview ilustrativo em hover */}
                <div className="pointer-events-none invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute bottom-full left-1/2 z-30 mb-2.5 -translate-x-1/2 w-56 rounded-xl border-2 border-emerald-200 bg-white p-3 shadow-xl shadow-emerald-950/15 hidden sm:flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                    <MeasurementFigure
                      metric={m.key}
                      className="h-6 w-6"
                      active
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">
                      {m.label}
                    </p>
                    <p className="text-[11px] leading-snug text-slate-500 mt-0.5">
                      {m.description}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Área do Gráfico */}
      <div className="pt-5">
        {consultas.length === 0 ? (
          <div className="relative flex h-56 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-6 text-center overflow-hidden">
            <div className="pointer-events-none absolute inset-x-8 inset-y-8 flex flex-col justify-between opacity-45">
              <div className="border-b border-dashed border-emerald-200" />
              <div className="border-b border-dashed border-emerald-200" />
              <div className="border-b border-dashed border-emerald-200" />
              <div className="border-b border-dashed border-emerald-200" />
            </div>
            <div className="relative z-10 flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-emerald-200 bg-white text-emerald-600 mb-3 shadow-2xs">
              <MeasurementFigure metric={selectedMetric} className="h-7 w-7" />
            </div>
            <p className="relative z-10 text-sm sm:text-base font-bold text-slate-900">
              Nenhuma consulta registrada ainda
            </p>
            <p className="relative z-10 text-xs text-slate-500 mt-1 max-w-md">
              Clique em &ldquo;Nova Consulta&rdquo; para registrar o peso e as
              medidas e iniciar o gráfico de evolução ao longo do tempo.
            </p>
          </div>
        ) : points.length === 0 ? (
          <div className="flex h-52 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-emerald-200 bg-white text-emerald-600 mb-3">
              <MeasurementFigure metric={selectedMetric} className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">
              {metricConfig.emptyMetricText}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              Adicione uma consulta informando {metricConfig.shortLabel.toLowerCase()} para visualizar a curva de evolução.
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Tooltip de detalhe */}
            <div className="mb-3 flex min-h-9 items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/50 px-3.5 py-2 text-xs">
              {activePoint ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
                  <span className="font-bold text-emerald-900">
                    {formatDateBR(activePoint.data)}
                  </span>
                  <span>
                    {metricConfig.shortLabel}:{" "}
                    <strong className="text-slate-900">
                      {formatMetricVal(activePoint.value, metricConfig.unit)}
                    </strong>
                  </span>
                  {activePoint.delta !== null && (
                    <span
                      className={
                        activePoint.delta < 0
                          ? "font-bold text-emerald-700"
                          : activePoint.delta > 0
                            ? "font-bold text-amber-700"
                            : "font-semibold text-slate-600"
                      }
                    >
                      ({activePoint.delta > 0 ? "+" : ""}
                      {formatMetricVal(activePoint.delta, metricConfig.unit)} vs.
                      anterior)
                    </span>
                  )}
                  {selectedMetric !== "peso" && activePoint.peso !== null && (
                    <span>
                      Peso:{" "}
                      <strong className="text-slate-900">
                        {formatMetricVal(activePoint.peso, "kg")}
                      </strong>
                    </span>
                  )}
                  {selectedMetric !== "cintura" &&
                    activePoint.cintura !== null && (
                      <span>
                        Cintura:{" "}
                        <strong className="text-slate-900">
                          {formatMetricVal(activePoint.cintura, "cm")}
                        </strong>
                      </span>
                    )}
                </div>
              ) : (
                <span className="text-slate-500">
                  Passe o mouse ou toque sobre os pontos do gráfico para
                  inspecionar cada consulta.
                </span>
              )}
              <span className="hidden sm:inline font-semibold text-emerald-700 shrink-0 ml-2">
                {points.length}{" "}
                {points.length === 1 ? "medição" : "medições"}
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full min-w-[420px] h-auto select-none"
                role="img"
                aria-label={`${metricConfig.title} ao longo das consultas`}
              >
                <defs>
                  <linearGradient
                    id="weightAreaGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {yTicks.map((tick, i) => {
                  const y = getY(tick)
                  return (
                    <g key={i}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={width - padRight}
                        y2={y}
                        stroke="#d1fae5"
                        strokeWidth={1.25}
                        strokeDasharray={i === 0 ? undefined : "4 4"}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[11px] font-semibold"
                      >
                        {tick.toFixed(1).replace(".", ",")}
                      </text>
                    </g>
                  )
                })}

                <text
                  x={padLeft - 10}
                  y={16}
                  textAnchor="end"
                  className="fill-emerald-700 text-[10px] font-bold uppercase"
                >
                  {metricConfig.unit}
                </text>

                {points.length >= 2 && (
                  <path d={areaPath} fill="url(#weightAreaGradient)" />
                )}

                {points.length >= 2 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {points.length === 1 && (
                  <line
                    x1={padLeft}
                    y1={getY(points[0].value)}
                    x2={width - padRight}
                    y2={getY(points[0].value)}
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="6 6"
                  />
                )}

                {points.map((point, idx) => {
                  const cx = getX(idx)
                  const cy = getY(point.value)
                  const isHovered = effectiveHoveredIndex === idx
                  const showValueLabel = points.length <= 10 || isHovered
                  const showDateLabel =
                    points.length <= 8 ||
                    idx === 0 ||
                    idx === points.length - 1 ||
                    idx % Math.ceil(points.length / 7) === 0 ||
                    isHovered

                  return (
                    <g
                      key={point.id}
                      onMouseEnter={() => {
                        setHoveredIndex(idx)
                        onHoverConsulta?.(point.id)
                      }}
                      onMouseLeave={() => {
                        setHoveredIndex(null)
                        onHoverConsulta?.(null)
                      }}
                      onClick={() => {
                        const next = hoveredIndex === idx ? null : idx
                        setHoveredIndex(next)
                        onHoverConsulta?.(next !== null ? point.id : null)
                      }}
                      className="cursor-pointer"
                    >
                      {isHovered && (
                        <line
                          x1={cx}
                          y1={padTop}
                          x2={cx}
                          y2={padTop + plotH}
                          stroke="#34d399"
                          strokeWidth={1.5}
                          strokeDasharray="3 3"
                        />
                      )}

                      <circle cx={cx} cy={cy} r={18} fill="transparent" />

                      {isHovered && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={10}
                          fill="#10b981"
                          fillOpacity={0.2}
                        />
                      )}

                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHovered ? 6.5 : 5}
                        fill={isHovered ? "#059669" : "#ffffff"}
                        stroke="#059669"
                        strokeWidth={3}
                      />

                      {showValueLabel && (
                        <text
                          x={cx}
                          y={cy - 12}
                          textAnchor="middle"
                          className={`text-[11px] font-bold ${
                            isHovered ? "fill-emerald-800" : "fill-slate-700"
                          }`}
                        >
                          {point.value.toFixed(1).replace(".", ",")}
                        </text>
                      )}

                      {showDateLabel && (
                        <text
                          x={cx}
                          y={height - 16}
                          textAnchor="middle"
                          className={`text-[11px] font-semibold ${
                            isHovered ? "fill-emerald-800" : "fill-slate-500"
                          }`}
                        >
                          {points.length <= 5
                            ? formatDateBR(point.data)
                            : formatDateShortBR(point.data)}
                        </text>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
