import type { Consulta, Paciente } from "@/lib/neon"
import { calcularIdade } from "@/lib/pacienteForm"

export type GrupoAlimento =
  | "carboidrato"
  | "proteina"
  | "gordura"
  | "fruta"
  | "vegetal"
  | "laticinio"

export interface ItemRefeicao {
  id: string
  alimento: string
  quantidade_g: number
  medida_caseira: string
  kcal: number
  proteinas_g: number
  carboidratos_g: number
  gorduras_g: number
  grupo: GrupoAlimento
}

export interface RefeicaoPlano {
  id: string
  nome: string
  horario: string
  itens: ItemRefeicao[]
}

export interface GrupoSubstituicao {
  grupo: string
  equivalencia: string
  opcoes: string[]
}

export interface MetasNutricionais {
  peso_referencia_kg: number
  altura_cm: number
  idade: number
  sexo_referencia: string
  imc: number | null
  tmb_kcal: number
  get_kcal: number
  vet_kcal: number
  fator_atividade: number
  estrategia_calorica: string
  proteinas_g: number
  carboidratos_g: number
  gorduras_g: number
  proteinas_pct: number
  carboidratos_pct: number
  gorduras_pct: number
  fibras_g: number
  hidratacao_meta_litros: number
  hidratacao_atual_litros: number | null
  refeicoes_por_dia: number
  horario_acorda: string
  horario_dorme: string
  avisos_calculo: string[]
  alertas_clinicos: string[]
  filtros_aplicados: string[]
}

export interface PlanoAlimentarConteudo extends Record<string, unknown> {
  versao: string
  titulo: string
  gerado_em: string
  peso_referencia_kg: number
  altura_cm: number
  idade: number
  tmb_kcal: number
  get_kcal: number
  vet_kcal: number
  fator_atividade: number
  estrategia_calorica: string
  metas_macros: {
    proteinas_g: number
    carboidratos_g: number
    gorduras_g: number
    proteinas_pct: number
    carboidratos_pct: number
    gorduras_pct: number
    fibras_g: number
  }
  hidratacao_meta_litros: number
  hidratacao_atual_litros: number | null
  filtros_aplicados: string[]
  alertas_clinicos: string[]
  refeicoes: RefeicaoPlano[]
  substituicoes: GrupoSubstituicao[]
  orientacoes_gerais: string[]
  suplementacao_observacao: string | null
  observacoes_nutricionista: string
  aviso_tecnico: string
}

type RestricaoTag =
  | "lactose"
  | "gluten"
  | "ovo"
  | "amendoim"
  | "soja"
  | "carne_vermelha"
  | "frutos_do_mar"
  | "acucar"

interface TacoFood {
  id: string
  nome: string
  grupo: GrupoAlimento
  /** Valores TACO por 100 g de parte comestível (preparo pronto/cozido) */
  kcal100: number
  prot100: number
  carb100: number
  gord100: number
  /** Descrição da medida caseira para a porção de referência */
  medidaRefGramas: number
  medidaRefUnidade: string
  medidaRefPlural: string
  /** Ocasiões em que o alimento faz sentido */
  ocasioes: ("cafe" | "lanche" | "almoco" | "jantar" | "ceia")[]
  contains: RestricaoTag[]
  /** Adequado para controle glicêmico (baixo/médio IG) */
  baixoIG?: boolean
}

const TACO_FOODS: TacoFood[] = [
  // PROTEÍNAS — Café / Lanches / Ceia
  {
    id: "ovo_mexido",
    nome: "Ovo de galinha mexido ou cozido",
    grupo: "proteina",
    kcal100: 146,
    prot100: 13.3,
    carb100: 0.6,
    gord100: 9.5,
    medidaRefGramas: 50,
    medidaRefUnidade: "unidade média",
    medidaRefPlural: "unidades médias",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: ["ovo"],
    baixoIG: true,
  },
  {
    id: "frango_desfiado",
    nome: "Peito de frango cozido e desfiado",
    grupo: "proteina",
    kcal100: 159,
    prot100: 32.0,
    carb100: 0,
    gord100: 2.5,
    medidaRefGramas: 30,
    medidaRefUnidade: "colher de sopa cheia",
    medidaRefPlural: "colheres de sopa cheias",
    ocasioes: ["cafe", "lanche", "almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "iogurte_natural",
    nome: "Iogurte natural desnatado sem açúcar",
    grupo: "laticinio",
    kcal100: 41,
    prot100: 3.8,
    carb100: 5.8,
    gord100: 0.3,
    medidaRefGramas: 170,
    medidaRefUnidade: "pote individual",
    medidaRefPlural: "potes individuais",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: ["lactose"],
    baixoIG: true,
  },
  {
    id: "queijo_minas",
    nome: "Queijo minas frescal light",
    grupo: "laticinio",
    kcal100: 165,
    prot100: 17.4,
    carb100: 2.5,
    gord100: 9.5,
    medidaRefGramas: 30,
    medidaRefUnidade: "fatia média",
    medidaRefPlural: "fatias médias",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: ["lactose"],
    baixoIG: true,
  },
  {
    id: "tofu_grelhado",
    nome: "Tofu firme grelhado com ervas",
    grupo: "proteina",
    kcal100: 76,
    prot100: 8.1,
    carb100: 1.9,
    gord100: 4.8,
    medidaRefGramas: 50,
    medidaRefUnidade: "fatia média",
    medidaRefPlural: "fatias médias",
    ocasioes: ["cafe", "lanche", "almoco", "jantar"],
    contains: ["soja"],
    baixoIG: true,
  },
  {
    id: "homus_grao_bico",
    nome: "Pasta de grão-de-bico (homus caseiro)",
    grupo: "proteina",
    kcal100: 166,
    prot100: 7.9,
    carb100: 14.3,
    gord100: 9.6,
    medidaRefGramas: 30,
    medidaRefUnidade: "colher de sopa cheia",
    medidaRefPlural: "colheres de sopa cheias",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: [],
    baixoIG: true,
  },

  // PROTEÍNAS — Almoço / Jantar
  {
    id: "frango_grelhado",
    nome: "Peito de frango grelhado sem pele",
    grupo: "proteina",
    kcal100: 159,
    prot100: 32.0,
    carb100: 0,
    gord100: 2.5,
    medidaRefGramas: 100,
    medidaRefUnidade: "filé médio",
    medidaRefPlural: "filés médios",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "tilapia_grelhada",
    nome: "Filé de tilápia grelhado ou assado",
    grupo: "proteina",
    kcal100: 128,
    prot100: 26.2,
    carb100: 0,
    gord100: 2.7,
    medidaRefGramas: 100,
    medidaRefUnidade: "filé médio",
    medidaRefPlural: "filés médios",
    ocasioes: ["almoco", "jantar"],
    contains: ["frutos_do_mar"],
    baixoIG: true,
  },
  {
    id: "patinho_grelhado",
    nome: "Carne bovina magra (patinho grelhado/moído)",
    grupo: "proteina",
    kcal100: 219,
    prot100: 35.9,
    carb100: 0,
    gord100: 7.3,
    medidaRefGramas: 100,
    medidaRefUnidade: "bife médio",
    medidaRefPlural: "bifes médios",
    ocasioes: ["almoco", "jantar"],
    contains: ["carne_vermelha"],
    baixoIG: true,
  },
  {
    id: "omelete_ervas",
    nome: "Omelete simples com ervas naturais",
    grupo: "proteina",
    kcal100: 154,
    prot100: 11.2,
    carb100: 1.0,
    gord100: 11.5,
    medidaRefGramas: 100,
    medidaRefUnidade: "porção (2 ovos)",
    medidaRefPlural: "porções",
    ocasioes: ["jantar", "cafe"],
    contains: ["ovo"],
    baixoIG: true,
  },

  // CARBOIDRATOS — Café / Lanches
  {
    id: "pao_integral",
    nome: "Pão de forma 100% integral",
    grupo: "carboidrato",
    kcal100: 253,
    prot100: 9.4,
    carb100: 49.9,
    gord100: 3.7,
    medidaRefGramas: 25,
    medidaRefUnidade: "fatia",
    medidaRefPlural: "fatias",
    ocasioes: ["cafe", "lanche"],
    contains: ["gluten"],
    baixoIG: true,
  },
  {
    id: "aveia_flocos",
    nome: "Aveia em flocos finos ou grossos",
    grupo: "carboidrato",
    kcal100: 394,
    prot100: 13.9,
    carb100: 66.6,
    gord100: 8.5,
    medidaRefGramas: 15,
    medidaRefUnidade: "colher de sopa cheia",
    medidaRefPlural: "colheres de sopa cheias",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: ["gluten"],
    baixoIG: true,
  },
  {
    id: "tapioca_chia",
    nome: "Goma de tapioca hidratada com semente de chia",
    grupo: "carboidrato",
    kcal100: 242,
    prot100: 0.6,
    carb100: 59.8,
    gord100: 0.3,
    medidaRefGramas: 20,
    medidaRefUnidade: "colher de sopa cheia",
    medidaRefPlural: "colheres de sopa cheias",
    ocasioes: ["cafe", "lanche"],
    contains: [],
    baixoIG: false,
  },
  {
    id: "cuscuz_milho",
    nome: "Cuscuz de milho cozido (flocão)",
    grupo: "carboidrato",
    kcal100: 113,
    prot100: 2.2,
    carb100: 25.3,
    gord100: 0.7,
    medidaRefGramas: 45,
    medidaRefUnidade: "colher de servir",
    medidaRefPlural: "colheres de servir",
    ocasioes: ["cafe", "lanche", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "batata_doce_cozida",
    nome: "Batata-doce cozida",
    grupo: "carboidrato",
    kcal100: 77,
    prot100: 0.6,
    carb100: 18.4,
    gord100: 0.1,
    medidaRefGramas: 50,
    medidaRefUnidade: "rodela média",
    medidaRefPlural: "rodelas médias",
    ocasioes: ["cafe", "lanche", "almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },

  // CARBOIDRATOS — Almoço / Jantar
  {
    id: "arroz_integral",
    nome: "Arroz integral cozido",
    grupo: "carboidrato",
    kcal100: 124,
    prot100: 2.6,
    carb100: 25.8,
    gord100: 1.0,
    medidaRefGramas: 30,
    medidaRefUnidade: "colher de sopa cheia",
    medidaRefPlural: "colheres de sopa cheias",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "feijao_carioca",
    nome: "Feijão carioca cozido (com caldo)",
    grupo: "carboidrato",
    kcal100: 76,
    prot100: 4.8,
    carb100: 13.6,
    gord100: 0.5,
    medidaRefGramas: 80,
    medidaRefUnidade: "concha pequena",
    medidaRefPlural: "conchas pequenas",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "mandioca_cozida",
    nome: "Mandioca (aipim) cozida",
    grupo: "carboidrato",
    kcal100: 125,
    prot100: 0.6,
    carb100: 30.1,
    gord100: 0.3,
    medidaRefGramas: 50,
    medidaRefUnidade: "pedaço pequeno",
    medidaRefPlural: "pedaços pequenos",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },

  // FRUTAS
  {
    id: "banana_prata",
    nome: "Banana prata in natura",
    grupo: "fruta",
    kcal100: 98,
    prot100: 1.3,
    carb100: 26.0,
    gord100: 0.1,
    medidaRefGramas: 70,
    medidaRefUnidade: "unidade média",
    medidaRefPlural: "unidades médias",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "mamao_papaia",
    nome: "Mamão papaia",
    grupo: "fruta",
    kcal100: 40,
    prot100: 0.5,
    carb100: 10.4,
    gord100: 0.1,
    medidaRefGramas: 150,
    medidaRefUnidade: "metade pequena",
    medidaRefPlural: "metades pequenas",
    ocasioes: ["cafe", "lanche"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "maca_fuji",
    nome: "Maçã com casca",
    grupo: "fruta",
    kcal100: 56,
    prot100: 0.3,
    carb100: 15.2,
    gord100: 0.1,
    medidaRefGramas: 130,
    medidaRefUnidade: "unidade média",
    medidaRefPlural: "unidades médias",
    ocasioes: ["lanche", "ceia", "cafe"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "morango",
    nome: "Morangos frescos",
    grupo: "fruta",
    kcal100: 30,
    prot100: 0.9,
    carb100: 6.8,
    gord100: 0.3,
    medidaRefGramas: 100,
    medidaRefUnidade: "xícara de chá (8 unidades)",
    medidaRefPlural: "xícaras de chá",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: [],
    baixoIG: true,
  },

  // VEGETAIS
  {
    id: "salada_folhas",
    nome: "Salada de folhas verdes variadas (alface, rúcula, agrião) + tomate",
    grupo: "vegetal",
    kcal100: 16,
    prot100: 1.2,
    carb100: 3.0,
    gord100: 0.2,
    medidaRefGramas: 100,
    medidaRefUnidade: "prato de sobremesa cheio",
    medidaRefPlural: "pratos de sobremesa cheios",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "legumes_cozidos",
    nome: "Legumes cozidos no vapor (brócolis, abobrinha, cenoura)",
    grupo: "vegetal",
    kcal100: 32,
    prot100: 2.1,
    carb100: 6.0,
    gord100: 0.3,
    medidaRefGramas: 50,
    medidaRefUnidade: "colher de servir",
    medidaRefPlural: "colheres de servir",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },

  // GORDURAS BOAS
  {
    id: "azeite_oliva",
    nome: "Azeite de oliva extravirgem",
    grupo: "gordura",
    kcal100: 884,
    prot100: 0,
    carb100: 0,
    gord100: 100,
    medidaRefGramas: 8,
    medidaRefUnidade: "colher de sobremesa",
    medidaRefPlural: "colheres de sobremesa",
    ocasioes: ["almoco", "jantar"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "castanha_para",
    nome: "Castanha-do-pará ou castanha-de-caju sem sal",
    grupo: "gordura",
    kcal100: 643,
    prot100: 14.5,
    carb100: 15.1,
    gord100: 63.5,
    medidaRefGramas: 5,
    medidaRefUnidade: "unidade",
    medidaRefPlural: "unidades",
    ocasioes: ["lanche", "ceia", "cafe"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "abacate",
    nome: "Abacate in natura",
    grupo: "gordura",
    kcal100: 96,
    prot100: 1.2,
    carb100: 6.0,
    gord100: 8.4,
    medidaRefGramas: 35,
    medidaRefUnidade: "colher de sopa cheia",
    medidaRefPlural: "colheres de sopa cheias",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: [],
    baixoIG: true,
  },
  {
    id: "semente_chia",
    nome: "Semente de chia ou linhaça dourada triturada",
    grupo: "gordura",
    kcal100: 486,
    prot100: 16.5,
    carb100: 42.1,
    gord100: 30.7,
    medidaRefGramas: 10,
    medidaRefUnidade: "colher de sobremesa",
    medidaRefPlural: "colheres de sobremesa",
    ocasioes: ["cafe", "lanche", "ceia"],
    contains: [],
    baixoIG: true,
  },
]

function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
}

function detectBlockedTags(paciente: Paciente): {
  blocked: Set<RestricaoTag>
  labels: string[]
} {
  const blocked = new Set<RestricaoTag>()
  const labels: string[] = []

  const allItems = [
    ...(paciente.alergias ?? []),
    ...(paciente.restricoes_alimentares ?? []),
    ...(paciente.patologias ?? []),
  ]
    .filter((item) => item && normalizeStr(item) !== "nenhum")
    .map((item) => item.trim())

  for (const raw of allItems) {
    const n = normalizeStr(raw)
    if (n.includes("lactose") || n.includes("leite")) {
      blocked.add("lactose")
      labels.push("Sem lactose / derivados de leite")
    }
    if (n.includes("gluten") || n.includes("trigo") || n.includes("celiac")) {
      blocked.add("gluten")
      labels.push("Sem glúten / trigo")
    }
    if (n.includes("ovo")) {
      blocked.add("ovo")
      labels.push("Sem ovo")
    }
    if (n.includes("amendoim")) {
      blocked.add("amendoim")
      labels.push("Sem amendoim")
    }
    if (n.includes("soja")) {
      blocked.add("soja")
      labels.push("Sem soja")
    }
    if (n.includes("carne vermelha") || n.includes("bovina")) {
      blocked.add("carne_vermelha")
      labels.push("Sem carne vermelha")
    }
    if (
      n.includes("frutos do mar") ||
      n.includes("peixe") ||
      n.includes("camarao")
    ) {
      blocked.add("frutos_do_mar")
      labels.push("Sem peixes / frutos do mar")
    }
    if (n.includes("acucar")) {
      blocked.add("acucar")
      labels.push("Sem açúcar adicionado")
    }
  }

  return {
    blocked,
    labels: Array.from(new Set(labels)),
  }
}

function getActivityFactor(nivel?: string | null): number {
  const n = normalizeStr(nivel ?? "")
  if (n.includes("sedent")) return 1.2
  if (n.includes("levemente")) return 1.375
  if (n.includes("moderadamente")) return 1.55
  if (n.includes("muito")) return 1.725
  if (n.includes("extremamente")) return 1.9
  return 1.375
}

function parseTimeMinutes(hhmm?: string | null, fallbackMinutes = 420): number {
  if (!hhmm) return fallbackMinutes
  const match = hhmm.match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return fallbackMinutes
  const h = Math.min(23, Math.max(0, parseInt(match[1], 10)))
  const m = Math.min(59, Math.max(0, parseInt(match[2], 10)))
  return h * 60 + m
}

function formatMinutesToHHMM(totalMin: number): string {
  const normalized = ((Math.round(totalMin) % 1440) + 1440) % 1440
  const h = Math.floor(normalized / 60)
  const m = Math.round((normalized % 60) / 15) * 15
  const finalH = m === 60 ? (h + 1) % 24 : h
  const finalM = m === 60 ? 0 : m
  return `${String(finalH).padStart(2, "0")}:${String(finalM).padStart(2, "0")}`
}

function buildMealSlots(
  count: number,
  acordaStr: string,
  dormeStr: string
): {
  nome: string
  tipo: "cafe" | "lanche" | "almoco" | "jantar" | "ceia"
  horario: string
  pesoCalorico: number
}[] {
  const wakeMin = parseTimeMinutes(acordaStr, 7 * 60)
  let sleepMin = parseTimeMinutes(dormeStr, 22 * 60 + 30)
  if (sleepMin <= wakeMin + 240) {
    sleepMin = wakeMin + 15 * 60
  }

  const firstMeal = wakeMin + 30
  const lastMeal = Math.max(firstMeal + 360, sleepMin - 90)
  const span = lastMeal - firstMeal

  const clamped = Math.min(6, Math.max(3, count))

  if (clamped === 3) {
    return [
      {
        nome: "Café da manhã",
        tipo: "cafe",
        horario: formatMinutesToHHMM(firstMeal),
        pesoCalorico: 0.27,
      },
      {
        nome: "Almoço",
        tipo: "almoco",
        horario: formatMinutesToHHMM(firstMeal + span * 0.45),
        pesoCalorico: 0.4,
      },
      {
        nome: "Jantar",
        tipo: "jantar",
        horario: formatMinutesToHHMM(lastMeal),
        pesoCalorico: 0.33,
      },
    ]
  }

  if (clamped === 4) {
    return [
      {
        nome: "Café da manhã",
        tipo: "cafe",
        horario: formatMinutesToHHMM(firstMeal),
        pesoCalorico: 0.23,
      },
      {
        nome: "Almoço",
        tipo: "almoco",
        horario: formatMinutesToHHMM(firstMeal + span * 0.38),
        pesoCalorico: 0.34,
      },
      {
        nome: "Lanche da tarde",
        tipo: "lanche",
        horario: formatMinutesToHHMM(firstMeal + span * 0.68),
        pesoCalorico: 0.16,
      },
      {
        nome: "Jantar",
        tipo: "jantar",
        horario: formatMinutesToHHMM(lastMeal),
        pesoCalorico: 0.27,
      },
    ]
  }

  if (clamped === 5) {
    return [
      {
        nome: "Café da manhã",
        tipo: "cafe",
        horario: formatMinutesToHHMM(firstMeal),
        pesoCalorico: 0.2,
      },
      {
        nome: "Lanche da manhã",
        tipo: "lanche",
        horario: formatMinutesToHHMM(firstMeal + span * 0.22),
        pesoCalorico: 0.1,
      },
      {
        nome: "Almoço",
        tipo: "almoco",
        horario: formatMinutesToHHMM(firstMeal + span * 0.44),
        pesoCalorico: 0.32,
      },
      {
        nome: "Lanche da tarde",
        tipo: "lanche",
        horario: formatMinutesToHHMM(firstMeal + span * 0.7),
        pesoCalorico: 0.14,
      },
      {
        nome: "Jantar",
        tipo: "jantar",
        horario: formatMinutesToHHMM(lastMeal),
        pesoCalorico: 0.24,
      },
    ]
  }

  // 6 refeições
  return [
    {
      nome: "Café da manhã",
      tipo: "cafe",
      horario: formatMinutesToHHMM(firstMeal),
      pesoCalorico: 0.19,
    },
    {
      nome: "Lanche da manhã",
      tipo: "lanche",
      horario: formatMinutesToHHMM(firstMeal + span * 0.19),
      pesoCalorico: 0.09,
    },
    {
      nome: "Almoço",
      tipo: "almoco",
      horario: formatMinutesToHHMM(firstMeal + span * 0.39),
      pesoCalorico: 0.3,
    },
    {
      nome: "Lanche da tarde",
      tipo: "lanche",
      horario: formatMinutesToHHMM(firstMeal + span * 0.62),
      pesoCalorico: 0.13,
    },
    {
      nome: "Jantar",
      tipo: "jantar",
      horario: formatMinutesToHHMM(firstMeal + span * 0.84),
      pesoCalorico: 0.21,
    },
    {
      nome: "Ceia",
      tipo: "ceia",
      horario: formatMinutesToHHMM(lastMeal),
      pesoCalorico: 0.08,
    },
  ]
}

function buildHouseholdMeasure(food: TacoFood, grams: number): string {
  const ratio = grams / food.medidaRefGramas
  const roundedHalf = Math.max(0.5, Math.round(ratio * 2) / 2)
  const formattedQty = Number.isInteger(roundedHalf)
    ? String(roundedHalf)
    : roundedHalf.toFixed(1).replace(".", ",")
  const unit =
    roundedHalf <= 1 ? food.medidaRefUnidade : food.medidaRefPlural
  return `${formattedQty} ${unit}`
}

function createMealItem(food: TacoFood, targetGrams: number, idx: number): ItemRefeicao {
  const step = food.medidaRefGramas <= 15 ? 5 : 10
  const grams = Math.max(step, Math.round(targetGrams / step) * step)
  const factor = grams / 100
  return {
    id: `${food.id}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    alimento: food.nome,
    quantidade_g: grams,
    medida_caseira: buildHouseholdMeasure(food, grams),
    kcal: Math.round(food.kcal100 * factor),
    proteinas_g: Number((food.prot100 * factor).toFixed(1)),
    carboidratos_g: Number((food.carb100 * factor).toFixed(1)),
    gorduras_g: Number((food.gord100 * factor).toFixed(1)),
    grupo: food.grupo,
  }
}

export function calcularNecessidadesNutricionais(
  paciente: Paciente,
  consultas: Consulta[]
): MetasNutricionais {
  const avisosCalculo: string[] = []
  const alertasClinicos: string[] = []

  // Peso de referência: última consulta com peso ou peso_inicial
  const sortedDesc = [...consultas].sort((a, b) =>
    (b.data_consulta ?? "").localeCompare(a.data_consulta ?? "")
  )
  const consultaComPeso = sortedDesc.find(
    (c) => c.peso !== null && c.peso !== undefined && Number(c.peso) > 0
  )

  let pesoRef = consultaComPeso?.peso
    ? Number(consultaComPeso.peso)
    : paciente.peso_inicial && Number(paciente.peso_inicial) > 0
      ? Number(paciente.peso_inicial)
      : 70

  if (
    !consultaComPeso?.peso &&
    (!paciente.peso_inicial || Number(paciente.peso_inicial) <= 0)
  ) {
    avisosCalculo.push(
      "Peso não cadastrado: usado valor estimado de 70 kg. Ajuste antes de gerar."
    )
    pesoRef = 70
  }

  let alturaCm =
    paciente.altura && Number(paciente.altura) > 0
      ? Number(paciente.altura)
      : 170
  if (!paciente.altura || Number(paciente.altura) <= 0) {
    avisosCalculo.push(
      "Altura não cadastrada: usado valor estimado de 170 cm. Ajuste antes de gerar."
    )
    alturaCm = 170
  }

  const idadeCalc = calcularIdade(paciente.data_nascimento)
  const idade = idadeCalc ?? 30
  if (idadeCalc === null) {
    avisosCalculo.push(
      "Data de nascimento não cadastrada: usada idade estimada de 30 anos."
    )
  }

  const sexoRef = paciente.sexo || "Não informado"
  const imc =
    pesoRef > 0 && alturaCm > 0
      ? Number((pesoRef / Math.pow(alturaCm / 100, 2)).toFixed(1))
      : null

  // Equação de Mifflin-St Jeor (1990)
  let tmbRaw: number
  if (sexoRef === "Masculino") {
    tmbRaw = 10 * pesoRef + 6.25 * alturaCm - 5 * idade + 5
  } else if (sexoRef === "Feminino") {
    tmbRaw = 10 * pesoRef + 6.25 * alturaCm - 5 * idade - 161
  } else {
    tmbRaw = 10 * pesoRef + 6.25 * alturaCm - 5 * idade - 78
    avisosCalculo.push(
      "Sexo biológico não especificado para Mifflin-St Jeor: usada média das equações."
    )
  }

  const tmbKcal = Math.max(1000, Math.round(tmbRaw))
  const fatorAtividade = getActivityFactor(paciente.nivel_atividade)
  const getKcal = Math.round(tmbKcal * fatorAtividade)

  const objetivosNorm = (paciente.objetivos ?? []).map(normalizeStr)
  const patologiasNorm = (paciente.patologias ?? []).map(normalizeStr)

  const querEmagrecer = objetivosNorm.some((o) => o.includes("emagrec"))
  const querMassa = objetivosNorm.some(
    (o) => o.includes("massa") || o.includes("hipertrof")
  )
  const querPerformance = objetivosNorm.some((o) => o.includes("performance"))
  const temDiabetes =
    objetivosNorm.some((o) => o.includes("diabet")) ||
    patologiasNorm.some((p) => p.includes("diabet"))
  const temHipertensao = patologiasNorm.some((p) => p.includes("hipertens"))
  const temColesterol = patologiasNorm.some((p) => p.includes("colesterol"))
  const temCeliaca = patologiasNorm.some((p) => p.includes("celiac"))
  const temSop = patologiasNorm.some(
    (p) => p.includes("ovario") || p.includes("sop")
  )
  const temTireoide = patologiasNorm.some((p) => p.includes("tireoid"))

  // Estratégia calórica (VET)
  let vetKcal = getKcal
  let estrategiaCalorica = "Manutenção calórica (equilíbrio energético)"

  if (querEmagrecer) {
    const deficit = Math.min(550, Math.round(getKcal * 0.2))
    vetKcal = Math.max(Math.max(tmbKcal, 1200), getKcal - deficit)
    estrategiaCalorica = `Déficit calórico moderado (-${getKcal - vetKcal} kcal/dia)`
  } else if (querMassa) {
    vetKcal = getKcal + 350
    estrategiaCalorica = "Superávit calórico controlado (+350 kcal/dia)"
  } else if (querPerformance) {
    vetKcal = getKcal + 200
    estrategiaCalorica = "Aporte energético para performance (+200 kcal/dia)"
  } else if (temDiabetes && imc !== null && imc >= 25) {
    const deficit = Math.round(getKcal * 0.12)
    vetKcal = Math.max(Math.max(tmbKcal, 1300), getKcal - deficit)
    estrategiaCalorica = `Redução calórica gradual para controle glicêmico (-${getKcal - vetKcal} kcal/dia)`
  }

  // Distribuição de macronutrientes conforme diretrizes clínicas
  let protPct = 22
  let gordPct = 28
  let carbPct = 50

  if (querEmagrecer) {
    const targetProtG = Math.min(2.1, Math.max(1.5, 1.8)) * pesoRef
    protPct = Math.min(34, Math.max(24, Math.round(((targetProtG * 4) / vetKcal) * 100)))
    gordPct = 26
    carbPct = 100 - protPct - gordPct
  } else if (querMassa || querPerformance) {
    const targetProtG = 1.9 * pesoRef
    protPct = Math.min(30, Math.max(22, Math.round(((targetProtG * 4) / vetKcal) * 100)))
    gordPct = 23
    carbPct = 100 - protPct - gordPct
  } else if (temDiabetes) {
    protPct = 24
    gordPct = 32
    carbPct = 44
  } else if (temHipertensao) {
    protPct = 20
    gordPct = 26
    carbPct = 54
  }

  const proteinasG = Math.round((vetKcal * (protPct / 100)) / 4)
  const gordurasG = Math.round((vetKcal * (gordPct / 100)) / 9)
  const carboidratosG = Math.round((vetKcal * (carbPct / 100)) / 4)
  const fibrasG = Math.max(25, Math.round((vetKcal / 1000) * 14))

  // Alertas clínicos baseados em patologias e medicamentos
  if (temDiabetes) {
    alertasClinicos.push(
      "Diabetes: priorizados carboidratos complexos de baixo/médio índice glicêmico, fibras ≥ 14 g/1.000 kcal e zero açúcar adicionado."
    )
  }
  if (temHipertensao) {
    alertasClinicos.push(
      "Hipertensão (padrão DASH): priorizar temperos naturais, alto consumo de frutas/vegetais ricos em potássio e limitar sódio a < 2.000 mg/dia."
    )
  }
  if (temColesterol) {
    alertasClinicos.push(
      "Colesterol alto: priorizadas gorduras mono/poli-insaturadas (azeite, castanhas, abacate), proteínas magras e aumento de fibras solúveis."
    )
  }
  if (temCeliaca) {
    alertasClinicos.push(
      "Doença celíaca: exclusão rigorosa de trigo, cevada, centeio e alimentos com glúten (atenção à contaminação cruzada)."
    )
  }
  if (temSop) {
    alertasClinicos.push(
      "SOP: distribuir proteínas e fibras em todas as refeições para modular a sensibilidade à insulina."
    )
  }
  if (temTireoide) {
    alertasClinicos.push(
      "Condição tireoidiana: respeitar intervalo entre medicação tireoidiana (em jejum) e o café da manhã conforme prescrição médica."
    )
  }
  if (paciente.medicamentos?.trim()) {
    alertasClinicos.push(
      `Medicamentos contínuos informados: avaliar possíveis interações fármaco-nutriente (${paciente.medicamentos.trim()}).`
    )
  }

  const { labels: filtrosAplicados } = detectBlockedTags(paciente)
  const hidratacaoMeta = Math.max(
    1.8,
    Number(((pesoRef * 35) / 1000).toFixed(1))
  )

  const refeicoesDia =
    paciente.refeicoes_por_dia && paciente.refeicoes_por_dia >= 3
      ? Math.min(6, paciente.refeicoes_por_dia)
      : 5

  return {
    peso_referencia_kg: pesoRef,
    altura_cm: alturaCm,
    idade,
    sexo_referencia: sexoRef,
    imc,
    tmb_kcal: tmbKcal,
    get_kcal: getKcal,
    vet_kcal: vetKcal,
    fator_atividade: fatorAtividade,
    estrategia_calorica: estrategiaCalorica,
    proteinas_g: proteinasG,
    carboidratos_g: carboidratosG,
    gorduras_g: gordurasG,
    proteinas_pct: protPct,
    carboidratos_pct: carbPct,
    gorduras_pct: gordPct,
    fibras_g: fibrasG,
    hidratacao_meta_litros: hidratacaoMeta,
    hidratacao_atual_litros:
      paciente.litros_agua !== null && paciente.litros_agua !== undefined
        ? Number(paciente.litros_agua)
        : null,
    refeicoes_por_dia: refeicoesDia,
    horario_acorda: paciente.horario_acorda || "07:00",
    horario_dorme: paciente.horario_dorme || "22:30",
    avisos_calculo: avisosCalculo,
    alertas_clinicos: alertasClinicos,
    filtros_aplicados: filtrosAplicados,
  }
}

export interface GerarPlanoOptions {
  titulo?: string
  vetKcal: number
  proteinasPct: number
  carboidratosPct: number
  gordurasPct: number
  refeicoesPorDia: number
  hidratacaoMetaLitros: number
  observacoesNutricionista?: string
}

export function gerarPlanoAlimentar(
  paciente: Paciente,
  consultas: Consulta[],
  options?: Partial<GerarPlanoOptions>
): PlanoAlimentarConteudo {
  const metas = calcularNecessidadesNutricionais(paciente, consultas)
  const { blocked, labels: filtrosAplicados } = detectBlockedTags(paciente)

  const vetKcal = Math.max(1100, Math.round(options?.vetKcal ?? metas.vet_kcal))
  const protPct = options?.proteinasPct ?? metas.proteinas_pct
  const carbPct = options?.carboidratosPct ?? metas.carboidratos_pct
  const gordPct = options?.gordurasPct ?? metas.gorduras_pct
  const refeicoesDia = Math.min(
    6,
    Math.max(3, Math.round(options?.refeicoesPorDia ?? metas.refeicoes_por_dia))
  )
  const hidratacaoMeta =
    options?.hidratacaoMetaLitros ?? metas.hidratacao_meta_litros

  const proteinasG = Math.round((vetKcal * (protPct / 100)) / 4)
  const carboidratosG = Math.round((vetKcal * (carbPct / 100)) / 4)
  const gordurasG = Math.round((vetKcal * (gordPct / 100)) / 9)
  const fibrasG = Math.max(25, Math.round((vetKcal / 1000) * 14))

  const temDiabetes =
    (paciente.patologias ?? []).some((p) =>
      normalizeStr(p).includes("diabet")
    ) ||
    (paciente.objetivos ?? []).some((o) => normalizeStr(o).includes("diabet"))

  // Filtrar banco TACO respeitando alergias e restrições
  const safeFoods = TACO_FOODS.filter(
    (food) => !food.contains.some((tag) => blocked.has(tag))
  )

  const pickFood = (
    grupo: GrupoAlimento | GrupoAlimento[],
    ocasiao: "cafe" | "lanche" | "almoco" | "jantar" | "ceia",
    variantIndex = 0
  ): TacoFood | null => {
    const grupos = Array.isArray(grupo) ? grupo : [grupo]
    let candidates = safeFoods.filter(
      (f) => grupos.includes(f.grupo) && f.ocasioes.includes(ocasiao)
    )
    if (temDiabetes) {
      const lowIg = candidates.filter((f) => f.baixoIG !== false)
      if (lowIg.length > 0) candidates = lowIg
    }
    if (candidates.length === 0) {
      candidates = safeFoods.filter((f) => grupos.includes(f.grupo))
    }
    if (candidates.length === 0) return null
    return candidates[variantIndex % candidates.length]
  }

  const slots = buildMealSlots(
    refeicoesDia,
    metas.horario_acorda,
    metas.horario_dorme
  )

  const refeicoes: RefeicaoPlano[] = slots.map((slot, slotIdx) => {
    const mealKcal = vetKcal * slot.pesoCalorico
    const itens: ItemRefeicao[] = []

    if (slot.tipo === "cafe") {
      const carb = pickFood("carboidrato", "cafe", 0)
      const prot = pickFood(["proteina", "laticinio"], "cafe", 0)
      const fruta = pickFood("fruta", "cafe", 0)
      const gord = pickFood("gordura", "cafe", 2)

      if (carb) {
        const g = ((mealKcal * 0.36) / carb.kcal100) * 100
        itens.push(createMealItem(carb, g, 0))
      }
      if (prot) {
        const g = ((mealKcal * 0.34) / prot.kcal100) * 100
        itens.push(createMealItem(prot, g, 1))
      }
      if (fruta) {
        const g = ((mealKcal * 0.18) / fruta.kcal100) * 100
        itens.push(createMealItem(fruta, g, 2))
      }
      if (gord) {
        const g = ((mealKcal * 0.12) / gord.kcal100) * 100
        itens.push(createMealItem(gord, g, 3))
      }
    } else if (slot.tipo === "almoco" || slot.tipo === "jantar") {
      const isJantar = slot.tipo === "jantar"
      const prot = pickFood("proteina", slot.tipo, isJantar ? 1 : 0)
      const carb = pickFood("carboidrato", slot.tipo, isJantar ? 2 : 0)
      const feijao = safeFoods.find((f) => f.id === "feijao_carioca") ?? null
      const salada = safeFoods.find((f) => f.id === "salada_folhas") ?? null
      const legumes = safeFoods.find((f) => f.id === "legumes_cozidos") ?? null
      const azeite = safeFoods.find((f) => f.id === "azeite_oliva") ?? null

      if (prot) {
        const g = ((mealKcal * 0.36) / prot.kcal100) * 100
        itens.push(createMealItem(prot, g, 0))
      }
      if (carb) {
        const share = !isJantar && feijao ? 0.25 : 0.36
        const g = ((mealKcal * share) / carb.kcal100) * 100
        itens.push(createMealItem(carb, g, 1))
      }
      if (!isJantar && feijao) {
        const g = ((mealKcal * 0.14) / feijao.kcal100) * 100
        itens.push(createMealItem(feijao, g, 2))
      }
      if (salada) {
        itens.push(createMealItem(salada, 100, 3))
      }
      if (legumes) {
        itens.push(createMealItem(legumes, 100, 4))
      }
      if (azeite) {
        const g = Math.min(15, Math.max(8, ((mealKcal * 0.14) / azeite.kcal100) * 100))
        itens.push(createMealItem(azeite, g, 5))
      }
    } else if (slot.tipo === "lanche") {
      const isTarde = slotIdx > 2
      const fruta = pickFood("fruta", "lanche", isTarde ? 2 : 1)
      const prot = pickFood(["laticinio", "proteina"], "lanche", isTarde ? 1 : 0)
      const gord = pickFood("gordura", "lanche", isTarde ? 0 : 1)

      if (prot) {
        const g = ((mealKcal * 0.42) / prot.kcal100) * 100
        itens.push(createMealItem(prot, g, 0))
      }
      if (fruta) {
        const g = ((mealKcal * 0.34) / fruta.kcal100) * 100
        itens.push(createMealItem(fruta, g, 1))
      }
      if (gord) {
        const g = ((mealKcal * 0.24) / gord.kcal100) * 100
        itens.push(createMealItem(gord, g, 2))
      }
    } else {
      // Ceia
      const prot = pickFood(["laticinio", "proteina"], "ceia", 0)
      const fruta = pickFood("fruta", "ceia", 3)
      const gord = pickFood("gordura", "ceia", 2)

      if (prot) {
        const g = ((mealKcal * 0.5) / prot.kcal100) * 100
        itens.push(createMealItem(prot, g, 0))
      }
      if (fruta) {
        const g = ((mealKcal * 0.3) / fruta.kcal100) * 100
        itens.push(createMealItem(fruta, g, 1))
      }
      if (gord) {
        const g = ((mealKcal * 0.2) / gord.kcal100) * 100
        itens.push(createMealItem(gord, g, 2))
      }
    }

    return {
      id: `ref_${slotIdx + 1}_${Math.random().toString(36).slice(2, 6)}`,
      nome: slot.nome,
      horario: slot.horario,
      itens,
    }
  })

  // Construir lista de substituições já filtrada por alergias/restrições
  const buildSubGroup = (
    grupoNome: string,
    equivalencia: string,
    grupos: GrupoAlimento[],
    kcalRef: number
  ): GrupoSubstituicao | null => {
    const candidates = safeFoods.filter((f) => grupos.includes(f.grupo))
    if (candidates.length === 0) return null
    const opcoes = candidates.slice(0, 5).map((f) => {
      const g = Math.max(10, Math.round(((kcalRef / f.kcal100) * 100) / 5) * 5)
      return `${f.nome} — ${g} g (${buildHouseholdMeasure(f, g)})`
    })
    return {
      grupo: grupoNome,
      equivalencia,
      opcoes,
    }
  }

  const substituicoes = [
    buildSubGroup(
      "Carboidratos complexos",
      "1 porção ≈ 120 kcal",
      ["carboidrato"],
      120
    ),
    buildSubGroup(
      "Proteínas magras",
      "1 porção ≈ 150 kcal",
      ["proteina"],
      150
    ),
    buildSubGroup("Frutas", "1 porção ≈ 70 kcal", ["fruta"], 70),
    buildSubGroup("Gorduras boas", "1 porção ≈ 75 kcal", ["gordura"], 75),
    ...(blocked.has("lactose")
      ? []
      : [
          buildSubGroup(
            "Laticínios magros",
            "1 porção ≈ 80 kcal",
            ["laticinio"],
            80
          ),
        ]),
  ].filter((g): g is GrupoSubstituicao => g !== null)

  const objetivoPrincipal =
    (paciente.objetivos ?? []).filter(Boolean)[0] || "Saúde e Equilíbrio"

  const orientacoesGerais: string[] = [
    `Hidratação diária: meta de ${hidratacaoMeta.toFixed(1).replace(".", ",")} litros de água ao longo do dia${
      metas.hidratacao_atual_litros !== null
        ? ` (consumo atual informado: ${metas.hidratacao_atual_litros.toFixed(1).replace(".", ",")} L/dia).`
        : "."
    }`,
    "Prefira alimentos in natura ou minimamente processados (Guia Alimentar para a População Brasileira) e utilize ervas e especiarias naturais no preparo.",
    "Respeite a mastigação lenta e os sinais de fome e saciedade; utilize a lista de substituições sempre que precisar variar o cardápio.",
    "Pesagens de referência consideram alimentos prontos para consumo (cozidos/grelhados, padrão TACO).",
  ]

  if (paciente.atividade_fisica && paciente.atividade_fisica_descricao?.trim()) {
    orientacoesGerais.push(
      `Rotina de exercícios (${paciente.atividade_fisica_descricao.trim()}): mantenha boa hidratação antes, durante e após o treino e procure posicionar uma refeição com carboidrato e proteína próximo ao horário de treino.`
    )
  }

  const titulo =
    options?.titulo?.trim() ||
    `Plano Alimentar — ${objetivoPrincipal} (${vetKcal} kcal)`

  return {
    versao: "1.0",
    titulo,
    gerado_em: new Date().toISOString(),
    peso_referencia_kg: metas.peso_referencia_kg,
    altura_cm: metas.altura_cm,
    idade: metas.idade,
    tmb_kcal: metas.tmb_kcal,
    get_kcal: metas.get_kcal,
    vet_kcal: vetKcal,
    fator_atividade: metas.fator_atividade,
    estrategia_calorica: metas.estrategia_calorica,
    metas_macros: {
      proteinas_g: proteinasG,
      carboidratos_g: carboidratosG,
      gorduras_g: gordurasG,
      proteinas_pct: protPct,
      carboidratos_pct: carbPct,
      gorduras_pct: gordPct,
      fibras_g: fibrasG,
    },
    hidratacao_meta_litros: hidratacaoMeta,
    hidratacao_atual_litros: metas.hidratacao_atual_litros,
    filtros_aplicados: filtrosAplicados,
    alertas_clinicos: metas.alertas_clinicos,
    refeicoes,
    substituicoes,
    orientacoes_gerais: orientacoesGerais,
    suplementacao_observacao: paciente.suplementos?.trim() || null,
    observacoes_nutricionista: options?.observacoesNutricionista?.trim() || "",
    aviso_tecnico:
      "Proposta técnica gerada automaticamente a partir dos dados clínicos e tabela TACO. Conduta sujeita à revisão, personalização e assinatura do(a) nutricionista responsável (CFN).",
  }
}

export function somarTotaisPlano(refeicoes: RefeicaoPlano[]) {
  let kcal = 0
  let proteinas_g = 0
  let carboidratos_g = 0
  let gorduras_g = 0

  for (const ref of refeicoes) {
    for (const item of ref.itens) {
      kcal += Number(item.kcal) || 0
      proteinas_g += Number(item.proteinas_g) || 0
      carboidratos_g += Number(item.carboidratos_g) || 0
      gorduras_g += Number(item.gorduras_g) || 0
    }
  }

  return {
    kcal: Math.round(kcal),
    proteinas_g: Number(proteinas_g.toFixed(1)),
    carboidratos_g: Number(carboidratos_g.toFixed(1)),
    gorduras_g: Number(gorduras_g.toFixed(1)),
  }
}

export function isPlanoEstruturado(
  conteudo: Record<string, unknown>
): conteudo is PlanoAlimentarConteudo {
  return (
    Boolean(conteudo) &&
    typeof conteudo === "object" &&
    Array.isArray(conteudo.refeicoes) &&
    typeof conteudo.vet_kcal === "number"
  )
}

