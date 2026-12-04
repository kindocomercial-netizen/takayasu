import * as React from "react"

export type MeasurementFigureKey =
  | "peso"
  | "cintura"
  | "quadril"
  | "percentual_gordura"

interface FigureProps {
  className?: string
  active?: boolean
}

/**
 * Balança digital de peso corporal
 */
export function ScaleFigure({ className = "h-5 w-5", active }: FigureProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="5"
        width="24"
        height="22"
        rx="5"
        stroke="currentColor"
        strokeWidth="2.1"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? "0.14" : "0"}
      />
      {/* Visor superior da balança */}
      <rect
        x="9"
        y="8.5"
        width="14"
        height="5.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M16 14 L18.5 10.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Base dos pés */}
      <rect
        x="8.5"
        y="17"
        width="5.5"
        height="6.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="2 1.5"
      />
      <rect
        x="18"
        y="17"
        width="5.5"
        height="6.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="2 1.5"
      />
    </svg>
  )
}

/**
 * Cintura com fita métrica envolvendo o tronco
 */
export function WaistFigure({ className = "h-5 w-5", active }: FigureProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Contorno anatômico da cintura */}
      <path
        d="M9 5 C11.5 10.5, 11.5 14, 10.5 16 C9.5 18, 8.5 22, 9 27"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M23 5 C20.5 10.5, 20.5 14, 21.5 16 C22.5 18, 23.5 22, 23 27"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Fita métrica envolvendo a cintura */}
      <path
        d="M7.5 15.5 C12 18.5, 20 18.5, 24.5 15.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8.5 12.8 C12.5 15.2, 19.5 15.2, 23.5 12.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="2 2"
        strokeLinecap="round"
        opacity={active ? "0.95" : "0.7"}
      />
      {/* Ponta pendente da fita */}
      <path
        d="M21 17 L24.5 22.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Setinhas de medição */}
      <path
        d="M12.5 15.5 L12.5 17.5 M16 16.2 L16 18.2 M19.5 15.5 L19.5 17.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Quadril com fita métrica e destaque da linha pélvica
 */
export function HipFigure({ className = "h-5 w-5", active }: FigureProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Contorno da cintura descendo para o quadril e coxas */}
      <path
        d="M11 5 C11 9, 7 12.5, 7 17.5 C7 21.5, 9 24.5, 9.5 27.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M21 5 C21 9, 25 12.5, 25 17.5 C25 21.5, 23 24.5, 22.5 27.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Divisão interna das pernas */}
      <path
        d="M16 21.5 L16 27.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Fita métrica ao redor do quadril */}
      <path
        d="M5.5 17 C11 20.2, 21 20.2, 26.5 17"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M6.8 14.5 C11.5 17, 20.5 17, 25.2 14.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="2 2"
        strokeLinecap="round"
        opacity={active ? "0.95" : "0.7"}
      />
      <circle cx="16" cy="19.3" r="1.5" fill="currentColor" />
    </svg>
  )
}

/**
 * Composição corporal / % de Gordura (anel segmentado + símbolo %)
 */
export function BodyFatFigure({ className = "h-5 w-5", active }: FigureProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Anel externo de composição corporal */}
      <circle
        cx="16"
        cy="16"
        r="11.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="5 3"
        opacity={active ? "0.9" : "0.65"}
      />
      {/* Arco sólido de percentual */}
      <path
        d="M16 4.5 A11.5 11.5 0 0 1 27.5 16"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Símbolo % */}
      <circle cx="12.5" cy="12.5" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="19.5" cy="19.5" r="2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M20 12 L12 20"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function MeasurementFigure({
  metric,
  className,
  active,
}: {
  metric: MeasurementFigureKey
  className?: string
  active?: boolean
}) {
  switch (metric) {
    case "peso":
      return <ScaleFigure className={className} active={active} />
    case "cintura":
      return <WaistFigure className={className} active={active} />
    case "quadril":
      return <HipFigure className={className} active={active} />
    case "percentual_gordura":
      return <BodyFatFigure className={className} active={active} />
  }
}

/**
 * Ilustrações compactas para Sexo (Feminino, Masculino, Outro)
 */
export function GenderFigure({
  sexo,
  className = "h-4 w-4",
}: {
  sexo: string
  className?: string
}) {
  if (sexo === "Feminino") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="9" r="5" stroke="currentColor" strokeWidth="2.1" />
        <path
          d="M12 14 V21 M9 18 H15"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (sexo === "Masculino") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="10" cy="14" r="5" stroke="currentColor" strokeWidth="2.1" />
        <path
          d="M13.8 10.2 L19.5 4.5 M15 4.5 H19.5 V9"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2.1" />
      <path
        d="M12 3 V7.5 M12 16.5 V21 M9.5 19 H14.5 M15.3 8.7 L19.5 4.5 M16 4.5 H19.5 V8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

