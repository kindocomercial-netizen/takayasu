import * as React from "react"
import { authClient, neonClient, type Nutricionista } from "@/lib/neon"

export interface AuthUser {
  id: string
  name: string
  email: string
}

interface AuthContextValue {
  user: AuthUser | null
  nutricionista: Nutricionista | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (
    nome: string,
    email: string,
    password: string
  ) => Promise<{ error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

const STORAGE_USER_KEY = "nutri_takayasu_auth_user"

function translateAuthError(message?: string, code?: string): string {
  if (!message && !code) {
    return "Não foi possível concluir a autenticação. Verifique seus dados e tente novamente."
  }

  const normalized = `${code ?? ""} ${message ?? ""}`.toLowerCase()

  if (
    normalized.includes("invalid origin") ||
    normalized.includes("invalid_origin") ||
    normalized.includes("untrusted origin") ||
    normalized.includes("origin not allowed") ||
    normalized.includes("origin")
  ) {
    const currentOrigin =
      typeof window !== "undefined" ? window.location.origin : ""
    return `Domínio não autorizado no Neon Auth (${currentOrigin}). Adicione esta URL nos "Trusted Domains" do Neon Auth.`
  }

  if (
    normalized.includes("invalid email or password") ||
    normalized.includes("invalid_email_or_password") ||
    normalized.includes("invalid credentials") ||
    normalized.includes("invalid password") ||
    normalized.includes("user not found")
  ) {
    return "E-mail ou senha incorretos. Confira os dados digitados e tente novamente."
  }

  if (
    normalized.includes("user already exists") ||
    normalized.includes("user_already_exists") ||
    normalized.includes("already registered") ||
    normalized.includes("duplicate")
  ) {
    return "Já existe uma conta cadastrada com este e-mail. Tente fazer login."
  }

  if (
    normalized.includes("password") &&
    (normalized.includes("short") ||
      normalized.includes("min") ||
      normalized.includes("weak") ||
      normalized.includes("length"))
  ) {
    return "A senha não atende aos requisitos mínimos. Utilize no mínimo 9 caracteres."
  }

  if (normalized.includes("invalid email") || normalized.includes("invalid_email")) {
    return "O formato do e-mail informado é inválido."
  }

  if (normalized.includes("too many") || normalized.includes("rate limit")) {
    return "Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente."
  }

  if (normalized.includes("network") || normalized.includes("fetch")) {
    return "Erro de conexão com o servidor de autenticação. Verifique sua internet e as variáveis VITE_NEON_AUTH_URL."
  }

  const detail = [code, message].filter(Boolean).join(" — ")
  return detail
    ? `Não foi possível realizar a operação (${detail}).`
    : "Não foi possível realizar a operação. Verifique suas credenciais e tente novamente."
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_USER_KEY)
      return cached ? (JSON.parse(cached) as AuthUser) : null
    } catch {
      return null
    }
  })
  const [nutricionista, setNutricionista] =
    React.useState<Nutricionista | null>(null)
  const [loading, setLoading] = React.useState<boolean>(true)

  const syncNutricionistaRecord = React.useCallback(
    async (authUser: AuthUser) => {
      try {
        const { data: existing } = await neonClient
          .from("nutricionistas")
          .select("id, nome, email, created_at")
          .eq("id", authUser.id)
          .maybeSingle()

        if (existing) {
          setNutricionista(existing)
          return existing
        }

        const { data: inserted, error: insertError } = await neonClient
          .from("nutricionistas")
          .upsert(
            {
              id: authUser.id,
              nome: authUser.name || authUser.email.split("@")[0],
              email: authUser.email,
            },
            { onConflict: "id" }
          )
          .select("id, nome, email, created_at")
          .single()

        if (!insertError && inserted) {
          setNutricionista(inserted)
          return inserted
        }
      } catch (err) {
        console.warn("Aviso ao sincronizar registro de nutricionista:", err)
      }
      return null
    },
    []
  )

  React.useEffect(() => {
    let mounted = true

    async function checkSession() {
      try {
        const result = await authClient.getSession()
        const sessionUser = result?.data?.user
        const sessionObj = result?.data?.session

        if (!mounted) return

        if (sessionUser && sessionObj) {
          const currentUser: AuthUser = {
            id: sessionUser.id,
            name: sessionUser.name || sessionUser.email.split("@")[0],
            email: sessionUser.email,
          }
          setUser(currentUser)
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(currentUser))
          await syncNutricionistaRecord(currentUser)
        } else {
          setUser(null)
          setNutricionista(null)
          localStorage.removeItem(STORAGE_USER_KEY)
        }
      } catch {
        if (!mounted) return
        setUser(null)
        setNutricionista(null)
        localStorage.removeItem(STORAGE_USER_KEY)
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    void checkSession()

    return () => {
      mounted = false
    }
  }, [syncNutricionistaRecord])

  const signIn = async (
    email: string,
    password: string
  ): Promise<{ error?: string }> => {
    try {
      const cleanEmail = email.trim().toLowerCase()
      const result = await authClient.signIn.email({
        email: cleanEmail,
        password,
        rememberMe: true,
      })

      if (result.error) {
        return {
          error: translateAuthError(result.error.message, result.error.code),
        }
      }

      const signedUser = result.data?.user
      if (!signedUser) {
        const sessionRes = await authClient.getSession()
        if (!sessionRes.data?.user) {
          return {
            error:
              "E-mail ou senha incorretos. Confira os dados digitados e tente novamente.",
          }
        }
        const currentUser: AuthUser = {
          id: sessionRes.data.user.id,
          name:
            sessionRes.data.user.name ||
            sessionRes.data.user.email.split("@")[0],
          email: sessionRes.data.user.email,
        }
        setUser(currentUser)
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(currentUser))
        await syncNutricionistaRecord(currentUser)
        return {}
      }

      const currentUser: AuthUser = {
        id: signedUser.id,
        name: signedUser.name || signedUser.email.split("@")[0],
        email: signedUser.email,
      }

      setUser(currentUser)
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(currentUser))
      await syncNutricionistaRecord(currentUser)
      return {}
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined
      return { error: translateAuthError(message) }
    }
  }

  const signUp = async (
    nome: string,
    email: string,
    password: string
  ): Promise<{ error?: string }> => {
    try {
      const cleanName = nome.trim()
      const cleanEmail = email.trim().toLowerCase()

      if (password.length < 9) {
        return { error: "A senha deve ter no mínimo 9 caracteres." }
      }

      const result = await authClient.signUp.email({
        name: cleanName,
        email: cleanEmail,
        password,
      })

      if (result.error) {
        return {
          error: translateAuthError(result.error.message, result.error.code),
        }
      }

      const createdUser = result.data?.user
      if (!createdUser) {
        return {
          error:
            "Não foi possível finalizar a criação da conta. Tente novamente.",
        }
      }

      const currentUser: AuthUser = {
        id: createdUser.id,
        name: cleanName,
        email: cleanEmail,
      }

      // Salvar nome e email do nutricionista na tabela `nutricionistas` do Neon
      const { data: savedNutri, error: dbError } = await neonClient
        .from("nutricionistas")
        .upsert(
          {
            id: createdUser.id,
            nome: cleanName,
            email: cleanEmail,
          },
          { onConflict: "id" }
        )
        .select("id, nome, email, created_at")
        .single()

      if (dbError) {
        console.warn("Aviso ao salvar na tabela nutricionistas:", dbError)
      } else if (savedNutri) {
        setNutricionista(savedNutri)
      }

      setUser(currentUser)
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(currentUser))
      return {}
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined
      return { error: translateAuthError(message) }
    }
  }

  const signOut = async () => {
    try {
      await authClient.signOut()
    } finally {
      setUser(null)
      setNutricionista(null)
      localStorage.removeItem(STORAGE_USER_KEY)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        nutricionista,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth deve ser utilizado dentro de um AuthProvider")
  }
  return context
}

