import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { trackLead, trackCompleteRegistration } from "@/lib/metaTracking";
import { trackGoogleConversion } from "@/lib/googleAdsTracking";
import PaymentModal from "@/components/PaymentModal";
import SignupStepProgress from "@/components/SignupStepProgress";

import { validateInternationalPhone } from "@/lib/phoneValidation";
import { validateCPF, cleanCPF } from "@/lib/cpfValidation";

import {
  rawPhone, translateAuthError, getEdgeFunctionError,
  EMAIL_REGEX, buildInputClass, validateEmailDomain,
  type FieldErrors,
} from "@/lib/authUtils";
import OTPVerification from "@/components/auth/OTPVerification";
import SignupFormFields from "@/components/auth/SignupFormFields";

interface LandingPurchaseModalProps {
  open: boolean;
  onClose: () => void;
  tokenType: "pack";
  price: number;
  creditAmount?: number;
  freeMode?: boolean;
}

type Step = "register" | "otp" | "payment";

const LandingPurchaseModal = React.forwardRef<HTMLDivElement, LandingPurchaseModalProps>(
  ({ open, onClose, tokenType, price, creditAmount, freeMode }, ref) => {
    const navigate = useNavigate();
    const { user, signUp } = useAuth();

    const hasReferral = !!localStorage.getItem("affiliate_ref");
    const totalSteps = hasReferral ? 4 : 3;
    const stepLabels = hasReferral
      ? ["Identificação", "E-mail", "Telefone", "Segurança"]
      : ["Identificação", "Contato", "Segurança"];

    const tokenLabel = freeMode ? "Grátis" : `Pack ${creditAmount} créditos`;

    const [step, setStep] = useState<Step>("register");
    const [formStep, setFormStep] = useState(1);
    const [username, setUsername] = useState("");
    const [fullName, setFullName] = useState("");
    const [cpf, setCpf] = useState("");
    const [email, setEmail] = useState("");
    const [phoneDigits, setPhoneDigits] = useState("");
    const [countryCode, setCountryCode] = useState("55");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [otpValue, setOtpValue] = useState("");
    const [otpChannel] = useState<"email">("email");
    const [resendCountdown, setResendCountdown] = useState(0);
    const [newUserId, setNewUserId] = useState("");
    const [showPayment, setShowPayment] = useState(false);

    // ─── Effects ───────────────────────────────────────────
    useEffect(() => {
      if (open) {
        if (user) {
          if (freeMode) { handleGenerateTestToken(); }
          else { setNewUserId(user.id); setStep("payment"); setShowPayment(true); }
        } else {
          setStep("register"); setFormStep(1); setShowPayment(false); setNewUserId("");
        }
        setUsername(""); setFullName(""); setCpf(""); setEmail("");
        setPhoneDigits(""); setCountryCode("55"); setPassword(""); setConfirmPassword("");
        setErrors({}); setOtpValue(""); setLoading(false);
      }
    }, [open, user]);

    useEffect(() => {
      if (resendCountdown <= 0) return;
      const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }, [resendCountdown]);

    // ─── Helpers ───────────────────────────────────────────
    const clearFieldError = (field: keyof FieldErrors) => {
      setErrors((prev) => { if (!prev[field]) return prev; const next = { ...prev }; delete next[field]; return next; });
    };

    const inputClass = (field: keyof FieldErrors, base: string) => buildInputClass(field, base, errors);

    // ─── Validation ────────────────────────────────────────
    const validateCurrentStep = (): boolean => {
      const e: FieldErrors = {};
      if (hasReferral) {
        switch (formStep) {
          case 1:
            if (!fullName.trim()) e.fullName = "Nome completo é obrigatório";
            else if (fullName.trim().split(/\s+/).length < 2) e.fullName = "Informe nome e sobrenome";
            const cpfResult = validateCPF(cpf);
            if (!cpfResult.valid) e.cpf = cpfResult.error!;
            break;
          case 2:
            if (!email.trim()) e.email = "E-mail é obrigatório";
            else if (!EMAIL_REGEX.test(email)) e.email = "Formato de e-mail inválido";
            else { const domErr = validateEmailDomain(email); if (domErr) e.email = domErr; }
            break;
          case 3: {
            const r = validateInternationalPhone(countryCode, phoneDigits);
            if (!r.valid) e.phone = r.error!;
            break;
          }
          case 4:
            if (!password) e.password = "Senha é obrigatória";
            else if (password.length < 6) e.password = "Mínimo de 6 caracteres";
            if (!confirmPassword) e.confirmPassword = "Confirme sua senha";
            else if (password !== confirmPassword) e.confirmPassword = "As senhas não coincidem";
            break;
        }
      } else {
        switch (formStep) {
          case 1:
            if (!username.trim()) e.username = "Nome de usuário é obrigatório";
            else if (username.trim().length < 3) e.username = "Mínimo de 3 caracteres";
            if (!email.trim()) e.email = "E-mail é obrigatório";
            else if (!EMAIL_REGEX.test(email)) e.email = "Formato de e-mail inválido";
            else { const domErr = validateEmailDomain(email); if (domErr) e.email = domErr; }
            break;
          case 2: {
            const r = validateInternationalPhone(countryCode, phoneDigits);
            if (!r.valid) e.phone = r.error!;
            break;
          }
          case 3:
            if (!password) e.password = "Senha é obrigatória";
            else if (password.length < 6) e.password = "Mínimo de 6 caracteres";
            if (!confirmPassword) e.confirmPassword = "Confirme sua senha";
            else if (password !== confirmPassword) e.confirmPassword = "As senhas não coincidem";
            break;
        }
      }
      setErrors(e);
      return Object.keys(e).length === 0;
    };

    // ─── OTP ───────────────────────────────────────────────
    const sendOtp = useCallback(async () => {
      const phoneRaw = rawPhone(countryCode, phoneDigits);
      setLoading(true);
      try {
        const body: Record<string, string> = { phone: phoneRaw, email };
        if (hasReferral && cpf) body.cpf = cleanCPF(cpf);
        const { data, error } = await supabase.functions.invoke("send-otp", { body });
        if (error || data?.error) { const msg = await getEdgeFunctionError(error, data); throw new Error(msg); }
        toast.success("Código de verificação enviado para seu e-mail!");
        setStep("otp"); setResendCountdown(60); setOtpValue(""); setErrors({});
      } catch (err: any) {
        toast.error(translateAuthError(err.message || "Erro ao enviar código"));
      } finally { setLoading(false); }
    }, [countryCode, phoneDigits, email, cpf, hasReferral]);

    // ─── Token de teste ────────────────────────────────────
    const handleGenerateTestToken = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("generate-test-token");
        if (error || data?.error) { const msg = await getEdgeFunctionError(error, data); throw new Error(msg); }
        toast.success("Token de teste gerado com sucesso!");
        onClose(); navigate("/dashboard");
      } catch (err: any) {
        toast.error(err.message || "Erro ao gerar token de teste");
      } finally { setLoading(false); }
    };

    // ─── Form Submit ───────────────────────────────────────
    const handleRegisterSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (loading) return;
      if (formStep < totalSteps) { if (validateCurrentStep()) setFormStep((s) => s + 1); return; }
      if (!validateCurrentStep()) return;
      trackLead({ email, phone: rawPhone(countryCode, phoneDigits) });
      await sendOtp();
    };

    // ─── OTP Verify ────────────────────────────────────────
    const handleVerifyOtp = async () => {
      if (otpValue.length !== 6) { setErrors({ otp: "Digite o código de 6 dígitos" }); return; }
      setLoading(true); setErrors({});
      try {
        const phoneRaw = rawPhone(countryCode, phoneDigits);
        const { data, error } = await supabase.functions.invoke("verify-otp", {
          body: { phone: phoneRaw, email, otp: otpValue },
        });
        if (error || data?.error) { const msg = await getEdgeFunctionError(error, data); throw new Error(msg); }

        const { error: signUpError } = await signUp(
          email, password, hasReferral ? fullName : username,
          phoneRaw, hasReferral ? fullName : undefined, hasReferral ? cleanCPF(cpf) : undefined
        );
        if (signUpError) throw new Error(translateAuthError(signUpError.message));

        trackCompleteRegistration({ email, phone: phoneRaw });
        trackGoogleConversion();
        toast.success("Conta criada com sucesso!");

        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) { toast.info("Verifique seu e-mail para confirmar a conta, depois faça login."); onClose(); return; }

        supabase.functions.invoke("generate-test-token").catch(() => {});

        if (freeMode) { toast.success("Token de teste gerado com sucesso!"); onClose(); navigate("/dashboard"); return; }

        setNewUserId(signInData.user.id); setStep("payment"); setShowPayment(true);
      } catch (err: any) {
        const msg = translateAuthError(err.message || "Falha na verificação");
        setErrors({ otp: msg }); toast.error(msg);
      } finally { setLoading(false); }
    };

    // ─── Payment delegate ──────────────────────────────────
    if (showPayment && newUserId) {
      return (
        <PaymentModal ref={ref} open={open} onClose={onClose}
          onSuccess={() => { toast.success(`Token ${tokenLabel} gerado com sucesso!`); onClose(); navigate("/dashboard"); }}
          userId={newUserId} price={price} tokenType={tokenType} creditAmount={creditAmount}
        />
      );
    }

    // ─── Render ────────────────────────────────────────────
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent ref={ref} className="bg-card border-border max-w-md w-[calc(100vw-2rem)]"
          onInteractOutside={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()} onFocusOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="text-foreground text-center text-lg font-heading">
              {step === "otp" ? "Verificação" : freeMode ? "Resgatar Token Grátis" : `Comprar ${tokenLabel}`}
            </DialogTitle>
          </DialogHeader>

          {step === "register" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
              <p className="text-sm text-muted-foreground text-center">
                {freeMode ? "Crie sua conta para resgatar seu token grátis" : "Crie sua conta para continuar com a compra"}
              </p>
              <SignupStepProgress currentStep={formStep} totalSteps={totalSteps} labels={stepLabels} />

              <SignupFormFields
                hasReferral={hasReferral} formStep={formStep}
                fullName={fullName} cpf={cpf} username={username} email={email}
                phoneDigits={phoneDigits} countryCode={countryCode}
                password={password} confirmPassword={confirmPassword}
                showPassword={showPassword} errors={errors} inputClass={inputClass}
                onFullNameChange={setFullName} onCpfChange={setCpf}
                onUsernameChange={setUsername} onEmailChange={setEmail}
                onPhoneDigitsChange={setPhoneDigits} onCountryCodeChange={setCountryCode}
                onPasswordChange={setPassword} onConfirmPasswordChange={setConfirmPassword}
                onToggleShowPassword={() => setShowPassword(!showPassword)}
                clearFieldError={clearFieldError}
              />

              {formStep === totalSteps && !freeMode && (
                <div className="bg-secondary/50 rounded-md p-3 text-center">
                  <p className="text-sm font-medium text-foreground">Token {tokenLabel} — R${price.toFixed(2).replace('.', ',')}</p>
                </div>
              )}
              {formStep === totalSteps && freeMode && (
                <div className="bg-green-500/10 rounded-md p-3 text-center">
                  <p className="text-sm font-medium text-green-600">🎉 Token de teste gratuito — 50 créditos inclusos</p>
                </div>
              )}

              <div className="flex items-center gap-2">
                {formStep > 1 && (
                  <button type="button" onClick={() => { setErrors({}); setFormStep((s) => Math.max(1, s - 1)); }}
                    className="px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 rounded-md border border-border">
                    <ArrowLeft className="w-3 h-3" /> Voltar
                  </button>
                )}
                <button type="submit" disabled={loading}
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-2.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : formStep < totalSteps ? "Continuar" : "Criar conta"}
                </button>
              </div>
            </form>
          )}

          {step === "otp" && (
            <OTPVerification
              otpValue={otpValue} otpChannel={otpChannel}
              email={email} countryCode={countryCode} phoneDigits={phoneDigits}
              loading={loading} resendCountdown={resendCountdown} errors={errors}
              onOtpChange={(v) => { setOtpValue(v); clearFieldError("otp"); }}
              onVerify={handleVerifyOtp}
              onResend={() => { if (resendCountdown <= 0) sendOtp(); }}
              onBack={() => { setStep("register"); setFormStep(totalSteps); setErrors({}); }}
              verifyLabel="Verificar e continuar"
            />
          )}
        </DialogContent>
      </Dialog>
    );
  }
);

LandingPurchaseModal.displayName = "LandingPurchaseModal";
export default LandingPurchaseModal;
