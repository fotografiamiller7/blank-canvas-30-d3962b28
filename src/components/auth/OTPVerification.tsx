import { Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import type { FieldErrors } from "@/lib/authUtils";

interface OTPVerificationProps {
  otpValue: string;
  otpChannel: "email";
  email: string;
  countryCode: string;
  phoneDigits: string;
  loading: boolean;
  resendCountdown: number;
  errors: FieldErrors;
  onOtpChange: (v: string) => void;
  onVerify: () => void;
  onResend: () => void;
  onBack: () => void;
  verifyLabel?: string;
  maxLength?: number;
}

const OTPVerification = ({
  otpValue, email,
  loading, resendCountdown, errors,
  onOtpChange, onVerify, onResend, onBack,
  verifyLabel = "Verificar e criar conta",
  maxLength = 6,
}: OTPVerificationProps) => (
  <div className="space-y-6">
    <div className="text-center">
      <p className="text-sm text-muted-foreground mb-1">
        Código enviado para seu e-mail
      </p>
      <p className="text-sm font-medium text-foreground">
        {email}
      </p>
    </div>

    <div className="space-y-1">
      <div className="flex justify-center">
        <InputOTP maxLength={maxLength} value={otpValue} onChange={onOtpChange}>
          <InputOTPGroup>
            {Array.from({ length: maxLength }, (_, i) => (
              <InputOTPSlot key={i} index={i} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>
      {errors.otp && (
        <p className="flex items-center justify-center gap-1 text-xs text-destructive mt-2">
          <AlertCircle className="w-3 h-3 shrink-0" />
          {errors.otp}
        </p>
      )}
    </div>

    <button
      type="button"
      onClick={onVerify}
      disabled={loading || otpValue.length !== maxLength}
      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-2.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : verifyLabel}
    </button>

    <div className="flex items-center justify-between text-sm">
      <button
        type="button"
        onClick={onBack}
        className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
      >
        <ArrowLeft className="w-3 h-3" /> Voltar
      </button>
      <button
        type="button"
        onClick={onResend}
        disabled={resendCountdown > 0 || loading}
        className="text-primary hover:text-primary/80 transition-colors disabled:text-muted-foreground"
      >
        {resendCountdown > 0 ? `Reenviar em ${resendCountdown}s` : "Reenviar código"}
      </button>
    </div>
  </div>
);

export default OTPVerification;
