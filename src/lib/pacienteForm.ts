import type { Paciente } from "@/lib/neon"

export type PacienteTabId = "pessoal" | "clinico" | "habitos"

export const SEXO_OPCOES = ["Feminino", "Masculino", "Outro"] as const

export const OBJETIVOS_OPCOES = [
  "Emagrecer",
  "Ganhar massa",
  "Controlar diabetes",
  "Saúde geral",
  "Performance esportiva",
  "Reeducação alimentar",
] as const

export const NIVEL_ATIVIDADE_OPCOES = [
  "Sedentário",
  "Levemente ativo",
  "Moderadamente ativo",
  "Muito ativo",
  "Extremamente ativo",
] as const

export const PATOLOGIAS_OPCOES = [
  "Diabetes",
  "Hipertensão",
  "Hipotireoidismo",
  "Hipertireoidismo",
  "Síndrome do ovário policístico",
  "Doença celíaca",
  "Colesterol alto",
] as const

export const RESTRICOES_OPCOES = [
  "Lactose",
  "Glúten",
  "Açúcar",
  "Carne vermelha",
  "Frutos do mar",
] as const

export const ALERGIAS_OPCOES = [
  "Amendoim",
  "Leite",
  "Ovo",
  "Soja",
  "Trigo",
  "Frutos do mar",
] as const

export interface PacienteFormValues {
  // Aba 1 — Pessoal
  nome: string
  dataNascimento: string
  sexo: string
  telefone: string
  whatsapp: string
  email: string
  dataInicioTratamento: string

  // Aba 2 — Clínico
  peso: string
  altura: string
  objetivos: string[]
  objetivoTexto: string
  nivelAtividade: string
  patologias: string[]
  patologiaCustom: string
  restricoes: string[]
  restricaoCustom: string
  alergias: string[]
  alergiaCustom: string
  medicamentos: string
  suplementos: string

  // Aba 3 — Hábitos
  refeicoesPorDia: string
  horarioAcorda: string
  horarioDorme: string
  litrosAgua: string
  praticaAtividade: boolean | null
  atividadeDescricao: string
  observacoes: string
}

export function createEmptyPacienteForm(): PacienteFormValues {
  return {
    nome: "",
    dataNascimento: "",
    sexo: "",
    telefone: "",
    whatsapp: "",
    email: "",
    dataInicioTratamento: "",
    peso: "",
    altura: "",
    objetivos: [],
    objetivoTexto: "",
    nivelAtividade: "",
    patologias: [],
    patologiaCustom: "",
    restricoes: [],
    restricaoCustom: "",
    alergias: [],
    alergiaCustom: "",
    medicamentos: "",
    suplementos: "",
    refeicoesPorDia: "",
    horarioAcorda: "",
    horarioDorme: "",
    litrosAgua: "",
    praticaAtividade: null,
    atividadeDescricao: "",
    observacoes: "",
  }
}

export function pacienteToFormValues(paciente: Paciente): PacienteFormValues {
  return {
    nome: paciente.nome ?? "",
    dataNascimento: paciente.data_nascimento
      ? paciente.data_nascimento.split("T")[0]
      : "",
    sexo: paciente.sexo ?? "",
    telefone: paciente.telefone ?? "",
    whatsapp: paciente.whatsapp ?? "",
    email: paciente.email ?? "",
    dataInicioTratamento: "",
    peso:
      paciente.peso_inicial !== null && paciente.peso_inicial !== undefined
        ? String(paciente.peso_inicial)
        : "",
    altura:
      paciente.altura !== null && paciente.altura !== undefined
        ? String(paciente.altura)
        : "",
    objetivos: paciente.objetivos ?? [],
    objetivoTexto: paciente.objetivo_texto ?? "",
    nivelAtividade: paciente.nivel_atividade ?? "",
    patologias: paciente.patologias ?? [],
    patologiaCustom: "",
    restricoes: paciente.restricoes_alimentares ?? [],
    restricaoCustom: "",
    alergias: paciente.alergias ?? [],
    alergiaCustom: "",
    medicamentos: paciente.medicamentos ?? "",
    suplementos: paciente.suplementos ?? "",
    refeicoesPorDia:
      paciente.refeicoes_por_dia !== null &&
      paciente.refeicoes_por_dia !== undefined
        ? String(paciente.refeicoes_por_dia)
        : "",
    horarioAcorda: paciente.horario_acorda ?? "",
    horarioDorme: paciente.horario_dorme ?? "",
    litrosAgua:
      paciente.litros_agua !== null && paciente.litros_agua !== undefined
        ? String(paciente.litros_agua)
        : "",
    praticaAtividade:
      paciente.atividade_fisica === true
        ? true
        : paciente.atividade_fisica === false
          ? false
          : null,
    atividadeDescricao: paciente.atividade_fisica_descricao ?? "",
    observacoes: paciente.observacoes ?? "",
  }
}

export function buildPacienteDbPayload(values: PacienteFormValues) {
  const finalPatologias = [...values.patologias]
  if (
    values.patologiaCustom.trim() &&
    !finalPatologias.includes(values.patologiaCustom.trim())
  ) {
    finalPatologias.push(values.patologiaCustom.trim())
  }

  const finalRestricoes = [...values.restricoes]
  if (
    values.restricaoCustom.trim() &&
    !finalRestricoes.includes(values.restricaoCustom.trim())
  ) {
    finalRestricoes.push(values.restricaoCustom.trim())
  }

  const finalAlergias = [...values.alergias]
  if (
    values.alergiaCustom.trim() &&
    !finalAlergias.includes(values.alergiaCustom.trim())
  ) {
    finalAlergias.push(values.alergiaCustom.trim())
  }

  const pesoNum = values.peso
    ? parseFloat(values.peso.replace(",", "."))
    : null
  const alturaNum = values.altura
    ? parseFloat(values.altura.replace(",", "."))
    : null
  const refeicoesNum = values.refeicoesPorDia
    ? parseInt(values.refeicoesPorDia, 10)
    : null
  const aguaNum = values.litrosAgua
    ? parseFloat(values.litrosAgua.replace(",", "."))
    : null

  const horaAcordaFormatada = values.horarioAcorda.trim()
    ? converterNumeroParaHora(values.horarioAcorda)
    : null
  const horaDormeFormatada = values.horarioDorme.trim()
    ? converterNumeroParaHora(values.horarioDorme)
    : null

  return {
    nome: values.nome.trim(),
    data_nascimento: values.dataNascimento || null,
    sexo: values.sexo || null,
    telefone: values.telefone.trim() || null,
    whatsapp: values.whatsapp.trim() || null,
    email: values.email.trim() || null,
    peso_inicial:
      pesoNum !== null && Number.isFinite(pesoNum) ? pesoNum : null,
    altura: alturaNum !== null && Number.isFinite(alturaNum) ? alturaNum : null,
    objetivos: values.objetivos.length > 0 ? values.objetivos : null,
    objetivo_texto: values.objetivoTexto.trim() || null,
    nivel_atividade: values.nivelAtividade || null,
    patologias: finalPatologias.length > 0 ? finalPatologias : null,
    restricoes_alimentares:
      finalRestricoes.length > 0 ? finalRestricoes : null,
    alergias: finalAlergias.length > 0 ? finalAlergias : null,
    medicamentos: values.medicamentos.trim() || null,
    suplementos: values.suplementos.trim() || null,
    refeicoes_por_dia:
      refeicoesNum !== null && Number.isFinite(refeicoesNum)
        ? refeicoesNum
        : null,
    horario_acorda: horaAcordaFormatada,
    horario_dorme: horaDormeFormatada,
    litros_agua: aguaNum !== null && Number.isFinite(aguaNum) ? aguaNum : null,
    atividade_fisica: values.praticaAtividade,
    atividade_fisica_descricao:
      values.praticaAtividade && values.atividadeDescricao.trim()
        ? values.atividadeDescricao.trim()
        : null,
    observacoes: values.observacoes.trim() || null,
  }
}

export function formatPhoneBR(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (!digits) return ""
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function calcularIdade(dataNascimento?: string | null): number | null {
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

export function calcularIMC(
  pesoStr: string | number | null | undefined,
  alturaCmStr: string | number | null | undefined
): { valor: string; classificacao: string } | null {
  if (
    pesoStr === null ||
    pesoStr === undefined ||
    alturaCmStr === null ||
    alturaCmStr === undefined
  ) {
    return null
  }
  const peso = parseFloat(String(pesoStr).replace(",", "."))
  const alturaCm = parseFloat(String(alturaCmStr).replace(",", "."))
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
export function converterNumeroParaHora(raw: string): string {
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

export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function formatDateBR(isoDate?: string | null): string {
  if (!isoDate) return "—"
  const datePart = isoDate.split("T")[0]
  const [y, m, d] = datePart.split("-")
  if (!y || !m || !d) return isoDate
  return `${d}/${m}/${y}`
}

export function formatDateShortBR(isoDate?: string | null): string {
  if (!isoDate) return "—"
  const datePart = isoDate.split("T")[0]
  const [, m, d] = datePart.split("-")
  if (!m || !d) return isoDate
  return `${d}/${m}`
}

export function formatDateTimeBR(isoDate?: string | null): string {
  if (!isoDate) return "—"
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return formatDateBR(isoDate)
  return parsed.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}
