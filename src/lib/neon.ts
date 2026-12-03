import { createClient } from "@neon/neon-js"

export interface Nutricionista {
  id: string
  nome: string
  email: string
  created_at?: string
}

export interface Paciente {
  id: string
  nutricionista_id: string
  nome: string
  data_nascimento?: string | null
  sexo?: string | null
  telefone?: string | null
  whatsapp?: string | null
  email?: string | null
  peso_inicial?: number | null
  altura?: number | null
  objetivos?: string[] | null
  objetivo_texto?: string | null
  nivel_atividade?: string | null
  patologias?: string[] | null
  restricoes_alimentares?: string[] | null
  alergias?: string[] | null
  medicamentos?: string | null
  suplementos?: string | null
  refeicoes_por_dia?: number | null
  horario_acorda?: string | null
  horario_dorme?: string | null
  litros_agua?: number | null
  atividade_fisica?: boolean | null
  atividade_fisica_descricao?: string | null
  observacoes?: string | null
  created_at?: string
}

export interface Consulta {
  id: string
  paciente_id: string
  data_consulta: string
  peso?: number | null
  cintura?: number | null
  quadril?: number | null
  percentual_gordura?: number | null
  observacoes?: string | null
  proximo_retorno?: string | null
  created_at?: string
}

export interface PlanoAlimentar {
  id: string
  paciente_id: string
  conteudo: Record<string, unknown>
  created_at?: string
}

export interface Database {
  public: {
    Tables: {
      nutricionistas: {
        Row: Nutricionista
        Insert: {
          id?: string
          nome: string
          email: string
          created_at?: string
        }
        Update: {
          id?: string
          nome?: string
          email?: string
          created_at?: string
        }
        Relationships: []
      }
      pacientes: {
        Row: Paciente
        Insert: Omit<Paciente, "id" | "created_at"> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Paciente>
        Relationships: []
      }
      consultas: {
        Row: Consulta
        Insert: Omit<Consulta, "id" | "created_at"> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Consulta>
        Relationships: []
      }
      planos_alimentares: {
        Row: PlanoAlimentar
        Insert: Omit<PlanoAlimentar, "id" | "created_at"> & {
          id?: string
          created_at?: string
        }
        Update: Partial<PlanoAlimentar>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}

const neonAuthUrl = import.meta.env.VITE_NEON_AUTH_URL?.trim()
const neonDataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL?.trim()

if (!neonAuthUrl || !neonDataApiUrl) {
  throw new Error(
    "Configuração do Neon ausente. Defina VITE_NEON_AUTH_URL e VITE_NEON_DATA_API_URL no arquivo .env."
  )
}

export const neonClient = createClient<Database>({
  auth: {
    url: neonAuthUrl,
  },
  dataApi: {
    url: neonDataApiUrl,
  },
})

export const authClient = neonClient.auth
