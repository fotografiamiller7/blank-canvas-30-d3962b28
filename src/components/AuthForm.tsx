import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Loader2, Mail, Lock, ArrowLeft, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { trackLead, trackCompleteRegistration } from "@/lib/metaTracking";
import { trackGoogleConversion } from "@/lib/googleAdsTracking";
import { validateInternationalPhone } from "@/lib/phoneValidation";
import PhoneInput from "@/components/PhoneInput";

import {
  rawPhone, translateAuthError,
  EMAIL_REGEX, getPasswordStrength, buildInputClass,
  validateEmailDomain, validateEmailPattern,
  type FieldErrors,
} from "@/lib/authUtils";
import FieldError from "@/components/auth/FieldError";
import PasswordFields from "@/components/auth/PasswordFields";
import OTPVerification from "@/components/auth/OTPVerification";

const AuthForm = () => {
  const [searchParams] = useSearchParams();
  const hasReferral = !!searchParams.get("ref") || !!localStorage.getItem("affiliate_ref");

  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [countryCode, setCountryCode] = useState("55");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [shakeFields, setShakeFields] = useState<Set<string>>(new Set());

  // Forgot password state
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<"email" | "code" | "newPassword">("email");
  const [recoveryOtp, setRecoveryOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [recoveryResendCountdown, setRecoveryResendCountdown] = useState(0);

  const triggerShake = (fields: string[]) => {
    setShakeFields(new Set(fields));
    setTimeout(() => setShakeFields(new Set()), 500);
  };

  const { signIn, signUp } = useAuth();

  useEffect(() => {
    if (recoveryResendCountdown <= 0) return;
    const timer = setTimeout(() => setRecoveryResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [recoveryResendCountdown]);

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const inputClass = (field: keyof FieldErrors, base: string) =>
    buildInputClass(field, base, errors, shakeFields);

  // ─── Validation ────────────────────────────────────────────
  const validateLogin = (): boolean => {
    const e: FieldErrors = {};
    if (!email.trim()) e.email = "E-mail é obrigatório";
    else if (!EMAIL_REGEX.test(email)) e.email = "Formato de e-mail inválido";
    else { const domErr = validateEmailDomain(email); if (domErr) e.email = domErr; }
    if (!password) e.password = "Senha é obrigatória";
    setErrors(e);
    const keys = Object.keys(e);
    if (keys.length) triggerShake(keys);
    return keys.length === 0;
  };

  const validateSignup = (): boolean => {
    const e: FieldErrors = {};
    if (!fullName.trim()) e.fullName = "Nome completo é obrigatório";
    else if (fullName.trim().split(/\s+/).length < 2) e.fullName = "Informe nome e sobrenome";
    if (!email.trim()) e.email = "E-mail é obrigatório";
    else if (!EMAIL_REGEX.test(email)) e.email = "Formato de e-mail inválido";
    else { const domErr = validateEmailDomain(email); if (domErr) e.email = domErr; }
    if (!e.email) { const patErr = validateEmailPattern(email); if (patErr) e.email = patErr; }
    const phoneResult = validateInternationalPhone(countryCode, phoneDigits);
    if (!phoneResult.valid) e.phone = phoneResult.error!;
    if (!password) e.password = "Senha é obrigatória";
    else if (password.length < 6) e.password = "Mínimo de 6 caracteres";
    else if (getPasswordStrength(password).level <= 1) e.password = "Senha muito fraca. Use letras, números e símbolos.";
    if (!confirmPassword) e.confirmPassword = "Confirme sua senha";
    else if (password !== confirmPassword) e.confirmPassword = "As senhas não coincidem";
    setErrors(e);
    const keys = Object.keys(e);
    if (keys.length) triggerShake(keys);
    return keys.length === 0;
  };

  // ─── Submit ────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (isLogin) {
      if (!validateLogin()) return;
      setLoading(true);
      try {
        const { error } = await signIn(email, password);
        if (error) throw new Error(translateAuthError(error.message));
        toast.success("Login realizado com sucesso");
      } catch (err: any) {
        const msg = translateAuthError(err.message || "Falha na autenticação");
        toast.error(msg);
        if (msg.includes("incorretos")) {
          setErrors({ email: "Verifique seu e-mail", password: "Verifique sua senha" });
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    // Signup
    if (!validateSignup()) return;
    setLoading(true);
    try {
      const phoneRaw = rawPhone(countryCode, phoneDigits);
      trackLead({ email, phone: phoneRaw });

      const { error: signUpError } = await signUp(
        email, password, fullName, phoneRaw, fullName
      );
      if (signUpError) {
        throw new Error(translateAuthError(signUpError.message));
      }

      trackCompleteRegistration({ email, phone: phoneRaw });
      trackGoogleConversion();
      toast.success("Conta criada com sucesso!");
    } catch (err: any) {
      const msg = translateAuthError(err.message || "Falha ao criar conta");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // ─── Forgot Password ──────────────────────────────────────
  const handleSendRecoveryCode = async () => {
    if (!email.trim() || !EMAIL_REGEX.test(email)) {
      setErrors({ email: "Digite um e-mail válido" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("Código de recuperação enviado para seu e-mail!");
      setForgotStep("code");
      setRecoveryResendCountdown(60);
      setRecoveryOtp("");
      setErrors({});
    } catch (err: any) {
      toast.error(translateAuthError(err.message || "Erro ao enviar código de recuperação"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecoveryOtp = async () => {
    if (recoveryOtp.length !== 8) {
      setErrors({ otp: "Digite o código de 8 dígitos" });
      return;
    }
    setLoading(true);
    setErrors({});
    try {
      sessionStorage.setItem("__recovery_flow", "1");
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: recoveryOtp,
        type: "recovery",
      });
      if (error) {
        sessionStorage.removeItem("__recovery_flow");
        throw error;
      }
      toast.success("Código verificado! Defina sua nova senha.");
      setForgotStep("newPassword");
      setErrors({});
    } catch (err: any) {
      const msg = translateAuthError(err.message || "Código inválido ou expirado");
      setErrors({ otp: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const e: FieldErrors = {};
    if (!newPassword) e.password = "Senha é obrigatória";
    else if (newPassword.length < 6) e.password = "Mínimo de 6 caracteres";
    else if (getPasswordStrength(newPassword).level <= 1) e.password = "Senha muito fraca. Use letras, números e símbolos.";
    if (!confirmNewPassword) e.confirmPassword = "Confirme sua senha";
    else if (newPassword !== confirmNewPassword) e.confirmPassword = "As senhas não coincidem";
    if (Object.keys(e).length) {
      setErrors(e);
      triggerShake(Object.keys(e));
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      sessionStorage.removeItem("__recovery_flow");
      toast.success("Senha atualizada com sucesso!");
      setForgotMode(false);
      setForgotStep("email");
      setNewPassword("");
      setConfirmNewPassword("");
      setRecoveryOtp("");
      setErrors({});
    } catch (err: any) {
      toast.error(translateAuthError(err.message || "Erro ao atualizar senha"));
    } finally {
      setLoading(false);
    }
  };

  if (forgotMode) {
    const forgotTitles = {
      email: { title: "Recuperar senha", desc: "Informe seu e-mail para receber o código de verificação" },
      code: { title: "Verificação por E-mail", desc: "Digite o código de 8 dígitos enviado para seu e-mail" },
      newPassword: { title: "Nova senha", desc: "Defina sua nova senha abaixo" },
    };
    const { title, desc } = forgotTitles[forgotStep];

    return (
      <div className="w-full">
        <h2 className="text-2xl font-bold text-foreground font-heading mb-1">{title}</h2>
        <p className="text-sm text-muted-foreground mb-6">{desc}</p>
        <div className="bg-card border border-border rounded-lg shadow-sm p-6 space-y-4">
          {forgotStep === "email" && (
            <form onSubmit={(ev) => { ev.preventDefault(); handleSendRecoveryCode(); }} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="email" value={email}
                    onChange={(ev) => { setEmail(ev.target.value); clearFieldError("email"); }}
                    placeholder="seu@email.com" autoFocus
                    className={inputClass("email", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                  />
                </div>
                <FieldError message={errors.email} />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-2.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enviar código"}
              </button>
              <div className="text-center">
                <button type="button" onClick={() => { setForgotMode(false); setForgotStep("email"); setErrors({}); }} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto">
                  <ArrowLeft className="w-3 h-3" /> Voltar ao login
                </button>
              </div>
            </form>
          )}

          {forgotStep === "code" && (
            <OTPVerification
              otpValue={recoveryOtp}
              otpChannel="email"
              email={email}
              countryCode=""
              phoneDigits=""
              loading={loading}
              resendCountdown={recoveryResendCountdown}
              errors={errors}
              onOtpChange={(v) => { setRecoveryOtp(v); clearFieldError("otp"); }}
              onVerify={handleVerifyRecoveryOtp}
              onResend={() => { if (recoveryResendCountdown <= 0) handleSendRecoveryCode(); }}
              onBack={() => { setForgotStep("email"); setErrors({}); }}
              verifyLabel="Verificar código"
              maxLength={8}
            />
          )}

          {forgotStep === "newPassword" && (
            <div className="space-y-4">
              <PasswordFields
                password={newPassword}
                confirmPassword={confirmNewPassword}
                showPassword={showPassword}
                errors={errors}
                inputClass={inputClass}
                onPasswordChange={(v) => { setNewPassword(v); clearFieldError("password"); }}
                onConfirmChange={(v) => { setConfirmNewPassword(v); clearFieldError("confirmPassword"); }}
                onToggleShow={() => setShowPassword(!showPassword)}
              />
              <button type="button" onClick={handleResetPassword} disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-2.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Atualizar senha"}
              </button>
              <div className="text-center">
                <button type="button" onClick={() => { setForgotMode(false); setForgotStep("email"); setErrors({}); setNewPassword(""); setConfirmNewPassword(""); }} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto">
                  <ArrowLeft className="w-3 h-3" /> Voltar ao login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── Main Form ─────────────────────────────────────────────
  return (
    <div className="w-full">
      <h2 className="text-2xl font-bold text-foreground font-heading mb-1">Acesse sua conta</h2>
      <p className="text-sm text-muted-foreground mb-6">Entre ou crie uma conta para continuar</p>

      <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-border">
          <button type="button" onClick={() => { setIsLogin(true); setErrors({}); }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${isLogin ? "text-primary border-b-2 border-primary bg-background" : "text-muted-foreground hover:text-foreground"}`}>
            Entrar
          </button>
          <button type="button" onClick={() => { setIsLogin(false); setErrors({}); }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${!isLogin ? "text-primary border-b-2 border-primary bg-background" : "text-muted-foreground hover:text-foreground"}`}>
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4" noValidate>
          {/* LOGIN */}
          {isLogin && (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); }} placeholder="seu@email.com" autoFocus
                    className={inputClass("email", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")} />
                </div>
                <FieldError message={errors.email} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); clearFieldError("password"); }} placeholder="••••••••"
                    className={inputClass("password", "w-full pl-10 pr-10 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <FieldError message={errors.password} />
              </div>
            </>
          )}

          {/* SIGNUP */}
          {!isLogin && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Nome completo</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text" value={fullName}
                    onChange={(e) => { setFullName(e.target.value); clearFieldError("fullName"); }}
                    placeholder="Seu nome completo" autoFocus
                    className={inputClass("fullName", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                  />
                </div>
                <FieldError message={errors.fullName} />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="email" value={email}
                    onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); }}
                    placeholder="seu@email.com"
                    className={inputClass("email", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                  />
                </div>
                <FieldError message={errors.email} />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Telefone / WhatsApp</label>
                <PhoneInput
                  countryCode={countryCode}
                  onCountryCodeChange={(code) => { setCountryCode(code); clearFieldError("phone"); }}
                  phoneDigits={phoneDigits}
                  onPhoneDigitsChange={(d) => { setPhoneDigits(d); clearFieldError("phone"); }}
                  error={errors.phone}
                />
                <FieldError message={errors.phone} />
              </div>

              <PasswordFields
                password={password} confirmPassword={confirmPassword}
                showPassword={showPassword} errors={errors} inputClass={inputClass}
                onPasswordChange={(v) => { setPassword(v); clearFieldError("password"); }}
                onConfirmChange={(v) => { setConfirmPassword(v); clearFieldError("confirmPassword"); }}
                onToggleShow={() => setShowPassword(!showPassword)}
              />
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-2.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isLogin ? "Entrar" : "Criar conta"}
          </button>

          {isLogin && (
            <div className="text-center pt-1">
              <button type="button" onClick={() => setForgotMode(true)} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                Esqueci minha senha
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AuthForm;
