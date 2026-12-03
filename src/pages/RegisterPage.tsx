import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus,
} from "lucide-react"
import { AuthLayout } from "@/components/AuthLayout"
import { BrandLogo } from "@/components/BrandLogo"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/contexts/AuthContext"

const MIN_PASSWORD_LENGTH = 9

export function RegisterPage() {
  const navigate = useNavigate()
  const { signUp } = useAuth()

  const [nome, setNome] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const passwordHasMinLength = password.length >= MIN_PASSWORD_LENGTH
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    if (!nome.trim()) {
      setError("Por favor, informe seu nome completo.")
      return
    }

    if (!email.trim()) {
      setError("Por favor, informe seu e-mail profissional.")
      return
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(
        `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`
      )
      return
    }

    if (password !== confirmPassword) {
      setError("As senhas digitadas não coincidem. Verifique e tente novamente.")
      return
    }

    setIsSubmitting(true)
    const result = await signUp(nome, email, password)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    navigate("/dashboard", { replace: true })
  }

  return (
    <AuthLayout>
      <Card className="border-emerald-100/90 shadow-2xl shadow-emerald-950/8">
        <CardHeader className="space-y-3 text-center pb-5">
          <div className="flex justify-center mb-1">
            <BrandLogo size="md" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold text-slate-900">
              Crie sua conta profissional
            </CardTitle>
            <CardDescription className="text-slate-500">
              Comece agora a organizar seu consultório no Nutri Takayasu
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <Alert variant="destructive" className="animate-in fade-in duration-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="nome">Nome completo</Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="nome"
                  type="text"
                  placeholder="Ex: Dra. Camila Takayasu"
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => {
                    setNome(e.target.value)
                    if (error) setError(null)
                  }}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com.br"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (error) setError(null)
                  }}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                <span
                  className={`text-xs font-medium flex items-center gap-1 ${
                    password.length === 0
                      ? "text-slate-400"
                      : passwordHasMinLength
                        ? "text-emerald-600"
                        : "text-amber-600"
                  }`}
                >
                  {passwordHasMinLength && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  Mínimo de {MIN_PASSWORD_LENGTH} caracteres
                </span>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Mínimo de 9 caracteres"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError(null)
                  }}
                  className="pl-10 pr-10"
                  minLength={MIN_PASSWORD_LENGTH}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-700 transition-colors cursor-pointer"
                  tabIndex={-1}
                  aria-label={
                    showPassword ? "Ocultar senha" : "Mostrar senha"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="confirmPassword">Confirmar senha</Label>
                {passwordsMatch && (
                  <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Senhas conferem
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repita a senha criada"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    if (error) setError(null)
                  }}
                  className="pl-10 pr-10"
                  minLength={MIN_PASSWORD_LENGTH}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-700 transition-colors cursor-pointer"
                  tabIndex={-1}
                  aria-label={
                    showConfirmPassword
                      ? "Ocultar confirmação de senha"
                      : "Mostrar confirmação de senha"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 rounded-2xl text-base mt-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Criando conta...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Criar conta
                </>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center border-t border-slate-100 pt-5">
          <Link
            to="/login"
            className="text-sm font-medium text-slate-600 hover:text-emerald-700 transition-colors"
          >
            Já tem conta?{" "}
            <span className="font-semibold text-emerald-600 underline-offset-4 hover:underline">
              Faça login
            </span>
          </Link>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}

