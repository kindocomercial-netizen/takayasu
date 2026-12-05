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

/**
 * Curva suave estilo shadcn/ui Blocks (monotone cubic Bezier sem overshoot)
 */
function buildSmoothSplinePath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return ""
  if (coords.length === 1) {
    return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  }
  if (coords.length === 2) {
    const [p0, p1] = coords
    const midX = (p0.x + p1.x) / 2
    return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
  }

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[Math.min(coords.length - 1, i + 2)]

    const tension = 0.22
    const cp1x = p1.x + (p2.x - p0.x) * tension
    let cp1y = p1.y + (p2.y - p0.y) * tension
    const cp2x = p2.x - (p3.x - p1.x) * tension
    let cp2y = p2.y - (p3.y - p1.y) * tension

    // Evita overshoot fora do intervalo [p1.y, p2.y]
    const minSegY = Math.min(p1.y, p2.y)
    const maxSegY = Math.max(p1.y, p2.y)
    cp1y = Math.max(minSegY, Math.min(maxSegY, cp1y))
    cp2y = Math.max(minSegY, Math.min(maxSegY, cp2y))

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }

  return d
}

export function WeightEvolutionChart({
  consultas,
  hoveredConsultaId = null,
  onHoverConsulta,
}: WeightEvolutionChartProps) {
  const [selectedMetric, setSelectedMetric] = React.useState<MetricKey>("peso")
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)
  const chartContainerRef = React.useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = React.useState<number>(680)

  React.useEffect(() => {
    const el = chartContainerRef.current
    if (!el) return

    const updateWidth = () => {
      const next = Math.round(el.getBoundingClientRect().width)
      if (next > 0) {
        setContainerWidth(next)
      }
    }

    updateWidth()

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => updateWidth())
      observer.observe(el)
      return () => observer.disconnect()
    }

    window.addEventListener("resize", updateWidth)
    return () => window.removeEventListener("resize", updateWidth)
  }, [])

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

  // Responsividade real inspirada em shadcn/ui Blocks (sem scroll horizontal no mobile)
  const isCompact = containerWidth < 460
  const width = Math.max(260, containerWidth)
  const height = isCompact ? 215 : 265
  const padLeft = isCompact ? 42 : 54
  const padRight = isCompact ? 18 : 28
  const padTop = isCompact ? 26 : 30
  const padBottom = isCompact ? 32 : 38
  const plotW = Math.max(120, width - padLeft - padRight)
  const plotH = Math.max(100, height - padTop - padBottom)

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

    const steps = isCompact ? 3 : 4
    const ticks: number[] = []
    for (let i = 0; i <= steps; i++) {
      ticks.push(computedMin + ((safeMax - computedMin) / steps) * i)
    }

    return { minY: computedMin, maxY: safeMax, yTicks: ticks }
  }, [points, isCompact])

  const getX = React.useCallback(
    (index: number) => {
      if (points.length <= 1) return padLeft + plotW / 2
      return padLeft + (index / (points.length - 1)) * plotW
    },
    [points.length, padLeft, plotW]
  )

  const getY = React.useCallback(
    (val: number) => {
      const ratio = (val - minY) / (maxY - minY || 1)
      return padTop + plotH - ratio * plotH
    },
    [minY, maxY, padTop, plotH]
  )

  const coords = React.useMemo(
    () => points.map((p, i) => ({ x: getX(i), y: getY(p.value) })),
    [points, getX, getY]
  )

  const linePath = React.useMemo(() => buildSmoothSplinePath(coords), [coords])

  const areaPath = React.useMemo(() => {
    if (coords.length < 2) return ""
    const baseline = (padTop + plotH).toFixed(1)
    const firstX = coords[0].x.toFixed(1)
    const lastX = coords[coords.length - 1].x.toFixed(1)
    return `${linePath} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`
  }, [linePath, coords, padTop, plotH])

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

  const activeCoord =
    effectiveHoveredIndex !== null && coords[effectiveHoveredIndex]
      ? coords[effectiveHoveredIndex]
      : null

  // Scrubbing por toque ou mouse (estilo shadcn/ui interactive area chart)
  const handlePointerScrub = (e: React.PointerEvent<SVGSVGElement>) => {
    if (points.length === 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = e.clientX - rect.left
    let closestIdx = 0
    let minDist = Infinity
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - relX)
      if (dist < minDist) {
        minDist = dist
        closestIdx = i
      }
    }
    setHoveredIndex(closestIdx)
    onHoverConsulta?.(points[closestIdx].id)
  }

  const handlePointerLeave = () => {
    setHoveredIndex(null)
    onHoverConsulta?.(null)
  }

  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-white shadow-sm overflow-hidden">
      {/* Cabeçalho estilo shadcn/ui Blocks (título + métricas KPI integradas + seletor limpo) */}
      <div className="border-b border-emerald-100 bg-gradient-to-b from-emerald-50/45 to-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-100 text-emerald-700">
              <MeasurementFigure
                metric={selectedMetric}
                className="h-6 w-6"
                active
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {metricConfig.title}
              </h3>
              <p className="text-xs text-slate-500">
                Acompanhamento cronológico ao longo das consultas
              </p>
            </div>
          </div>

          {/* KPIs compactos (3 colunas no mobile, inline no desktop) */}
          {points.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-2.5">
              <div className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-center sm:text-left">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Inicial
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums">
                  {firstVal !== null
                    ? formatMetricVal(firstVal, metricConfig.unit)
                    : "—"}
                </span>
              </div>

              <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-center sm:text-left">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  Atual
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-emerald-900 tabular-nums">
                  {latestVal !== null
                    ? formatMetricVal(latestVal, metricConfig.unit)
                    : "—"}
                </span>
              </div>

              <div
                className={cn(
                  "rounded-xl border px-2.5 py-1.5 text-center sm:text-left",
                  totalVariation === null
                    ? "border-slate-200 bg-slate-50 text-slate-500"
                    : totalVariation < 0
                      ? "border-emerald-300 bg-emerald-600 text-white"
                      : totalVariation > 0
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                )}
              >
                <span
                  className={cn(
                    "block text-[10px] font-semibold uppercase tracking-wider",
                    totalVariation !== null && totalVariation < 0
                      ? "text-emerald-100"
                      : "opacity-75"
                  )}
                >
                  Variação
                </span>
                <span className="inline-flex items-center justify-center sm:justify-start gap-1 text-xs sm:text-sm font-bold tabular-nums">
                  {totalVariation !== null ? (
                    <>
                      {totalVariation < 0 ? (
                        <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                      ) : totalVariation > 0 ? (
                        <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Minus className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {totalVariation > 0 ? "+" : ""}
                        {formatMetricVal(totalVariation, metricConfig.unit)}
                      </span>
                    </>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Seletor segmentado de métricas com figuras ilustrativas + hover */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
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
                    "w-full sm:w-auto inline-flex items-center justify-start gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:translate-y-0",
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:border-emerald-700"
                      : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-sm"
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
                  <span className="truncate">{m.label}</span>
                </button>

                {/* Preview ilustrativo flutuante em hover (desktop) */}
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

      {/* Área do Gráfico Responsivo (100% fluido, sem barra de rolagem horizontal) */}
      <div className="p-4 sm:p-6">
        {consultas.length === 0 ? (
          <div className="relative flex h-52 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-6 text-center overflow-hidden">
            <div className="pointer-events-none absolute inset-x-6 inset-y-8 flex flex-col justify-between opacity-45">
              <div className="border-b border-dashed border-emerald-200" />
              <div className="border-b border-dashed border-emerald-200" />
              <div className="border-b border-dashed border-emerald-200" />
              <div className="border-b border-dashed border-emerald-200" />
            </div>
            <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-emerald-200 bg-white text-emerald-600 mb-3 shadow-2xs">
              <MeasurementFigure metric={selectedMetric} className="h-6 w-6" />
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
          <div className="flex h-48 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-emerald-200 bg-white text-emerald-600 mb-3">
              <MeasurementFigure metric={selectedMetric} className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">
              {metricConfig.emptyMetricText}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              Adicione uma consulta informando{" "}
              {metricConfig.shortLabel.toLowerCase()} para visualizar a curva de
              evolução.
            </p>
          </div>
        ) : (
          <div ref={chartContainerRef} className="relative w-full">
            {/* Tooltip flutuante estilo shadcn/ui ChartTooltipContent */}
            {activePoint && activeCoord && (
              <div
                style={{
                  left:
                    activeCoord.x > width * 0.56
                      ? Math.max(8, activeCoord.x - (isCompact ? 156 : 196))
                      : Math.min(
                          width - (isCompact ? 160 : 200),
                          activeCoord.x + 12
                        ),
                  top: 6,
                }}
                className="pointer-events-none absolute z-20 w-[152px] sm:w-[192px] rounded-xl border border-emerald-200 bg-white/95 backdrop-blur-xs p-2.5 shadow-lg shadow-emerald-950/10 text-xs transition-all duration-100"
              >
                <p className="font-bold text-slate-900 border-b border-emerald-100 pb-1 mb-1.5">
                  {formatDateBR(activePoint.data)}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                    {metricConfig.shortLabel}
                  </span>
                  <span className="font-extrabold text-emerald-900 tabular-nums">
                    {formatMetricVal(activePoint.value, metricConfig.unit)}
                  </span>
                </div>
                {activePoint.delta !== null && (
                  <p
                    className={cn(
                      "text-[11px] font-bold mt-1 tabular-nums",
                      activePoint.delta < 0
                        ? "text-emerald-700"
                        : activePoint.delta > 0
                          ? "text-amber-700"
                          : "text-slate-500"
                    )}
                  >
                    {activePoint.delta > 0 ? "+" : ""}
                    {formatMetricVal(activePoint.delta, metricConfig.unit)} vs.
                    ant.
                  </p>
                )}
                {selectedMetric !== "peso" && activePoint.peso !== null && (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mt-1 pt-1 border-t border-slate-100">
                    <span>Peso</span>
                    <span className="font-semibold text-slate-700 tabular-nums">
                      {formatMetricVal(activePoint.peso, "kg")}
                    </span>
                  </div>
                )}
              </div>
            )}

            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              onPointerMove={handlePointerScrub}
              onPointerDown={handlePointerScrub}
              onPointerLeave={handlePointerLeave}
              className="block w-full h-auto select-none touch-pan-y cursor-crosshair"
              role="img"
              aria-label={`${metricConfig.title} ao longo das consultas`}
            >
              <defs>
                <linearGradient
                  id="shadcnAreaGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#10b981" stopOpacity="0.34" />
                  <stop offset="95%" stopColor="#10b981" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Linhas de grade horizontais limpas estilo shadcn/ui */}
              {yTicks.map((tick, i) => {
                const y = getY(tick)
                return (
                  <g key={i}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth={1}
                      strokeDasharray={i === 0 ? undefined : "3 3"}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] sm:text-[11px] font-medium tabular-nums"
                    >
                      {tick.toFixed(isCompact ? 0 : 1).replace(".", ",")}
                    </text>
                  </g>
                )
              })}

              {/* Unidade no topo do eixo Y */}
              <text
                x={padLeft - 8}
                y={14}
                textAnchor="end"
                className="fill-emerald-700 text-[10px] font-bold uppercase"
              >
                {metricConfig.unit}
              </text>

              {/* Área preenchida com gradiente suave */}
              {coords.length >= 2 && (
                <path d={areaPath} fill="url(#shadcnAreaGradient)" />
              )}

              {/* Curva suave principal */}
              {coords.length >= 2 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Linha horizontal de referência se houver apenas 1 ponto */}
              {coords.length === 1 && (
                <line
                  x1={padLeft}
                  y1={coords[0].y}
                  x2={width - padRight}
                  y2={coords[0].y}
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
              )}

              {/* Crosshair vertical no ponto ativo */}
              {activeCoord && (
                <line
                  x1={activeCoord.x}
                  y1={padTop}
                  x2={activeCoord.x}
                  y2={padTop + plotH}
                  stroke="#10b981"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
              )}

              {/* Pontos + rótulos do eixo X adaptados ao mobile */}
              {points.map((point, idx) => {
                const { x: cx, y: cy } = coords[idx]
                const isHovered = effectiveHoveredIndex === idx
                const maxVisibleLabels = isCompact ? 4 : 7
                const step = Math.max(
                  1,
                  Math.ceil(points.length / maxVisibleLabels)
                )
                const showDateLabel =
                  points.length <= maxVisibleLabels ||
                  idx === 0 ||
                  idx === points.length - 1 ||
                  idx % step === 0

                const showValueLabel =
                  (!isCompact && points.length <= 8) ||
                  (isCompact && points.length <= 4) ||
                  isHovered

                // Alinhamento inteligente nas bordas para nunca cortar texto no mobile
                const dateAnchor =
                  points.length > 1 && idx === 0
                    ? "start"
                    : points.length > 1 && idx === points.length - 1
                      ? "end"
                      : "middle"

                return (
                  <g key={point.id}>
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
                      r={isHovered ? 6 : isCompact ? 4.5 : 4.5}
                      fill={isHovered ? "#059669" : "#ffffff"}
                      stroke="#059669"
                      strokeWidth={2.5}
                    />

                    {showValueLabel && (
                      <text
                        x={cx}
                        y={cy - 11}
                        textAnchor={
                          points.length > 1 && idx === 0
                            ? "start"
                            : points.length > 1 && idx === points.length - 1
                              ? "end"
                              : "middle"
                        }
                        className={cn(
                          "text-[10px] sm:text-[11px] font-bold tabular-nums",
                          isHovered ? "fill-emerald-800" : "fill-slate-700"
                        )}
                      >
                        {point.value.toFixed(1).replace(".", ",")}
                      </text>
                    )}

                    {showDateLabel && (
                      <text
                        x={cx}
                        y={height - 10}
                        textAnchor={dateAnchor}
                        className={cn(
                          "text-[10px] sm:text-[11px] font-semibold tabular-nums",
                          isHovered ? "fill-emerald-800" : "fill-slate-500"
                        )}
                      >
                        {isCompact || points.length > 5
                          ? formatDateShortBR(point.data)
                          : formatDateBR(point.data)}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>

            {/* Dica sutil no rodapé */}
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
              <span>
                {isCompact
                  ? "Toque ou deslize no gráfico para inspecionar"
                  : "Passe o mouse pelo gráfico para inspecionar cada consulta"}
              </span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                {points.length}{" "}
                {points.length === 1 ? "medição" : "medições"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
