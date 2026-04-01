import { User, Mail, FileText } from "lucide-react";
import FieldError from "./FieldError";
import PasswordFields from "./PasswordFields";
import PhoneInput from "@/components/PhoneInput";
import { formatCPF } from "@/lib/cpfValidation";
import type { FieldErrors } from "@/lib/authUtils";

interface SignupFormFieldsProps {
  hasReferral: boolean;
  formStep: number;
  // field values
  fullName: string;
  cpf: string;
  username: string;
  email: string;
  phoneDigits: string;
  countryCode: string;
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  errors: FieldErrors;
  inputClass: (field: keyof FieldErrors, base: string) => string;
  // setters
  onFullNameChange: (v: string) => void;
  onCpfChange: (v: string) => void;
  onUsernameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onPhoneDigitsChange: (v: string) => void;
  onCountryCodeChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onConfirmPasswordChange: (v: string) => void;
  onToggleShowPassword: () => void;
  clearFieldError: (field: keyof FieldErrors) => void;
}

const SignupFormFields = (props: SignupFormFieldsProps) => {
  const {
    hasReferral, formStep,
    fullName, cpf, username, email, phoneDigits, countryCode,
    password, confirmPassword, showPassword, errors, inputClass,
    onFullNameChange, onCpfChange, onUsernameChange, onEmailChange,
    onPhoneDigitsChange, onCountryCodeChange, onPasswordChange,
    onConfirmPasswordChange, onToggleShowPassword, clearFieldError,
  } = props;

  const ic = (field: keyof FieldErrors, base: string) => inputClass(field, base);

  if (hasReferral) {
    switch (formStep) {
      case 1:
        return (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Nome completo</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => { onFullNameChange(e.target.value); clearFieldError("fullName"); }}
                  placeholder="Seu nome completo"
                  autoFocus
                  className={ic("fullName", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                />
              </div>
              <FieldError message={errors.fullName} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">CPF</label>
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={cpf}
                  onChange={(e) => { onCpfChange(formatCPF(e.target.value)); clearFieldError("cpf"); }}
                  placeholder="000.000.000-00"
                  maxLength={14}
                  className={ic("cpf", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                />
              </div>
              <FieldError message={errors.cpf} />
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { onEmailChange(e.target.value); clearFieldError("email"); }}
                  placeholder="seu@email.com"
                  autoFocus
                  className={ic("email", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                />
              </div>
              <FieldError message={errors.email} />
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Telefone / WhatsApp</label>
              <PhoneInput
                countryCode={countryCode}
                onCountryCodeChange={(code) => { onCountryCodeChange(code); clearFieldError("phone"); }}
                phoneDigits={phoneDigits}
                onPhoneDigitsChange={(d) => { onPhoneDigitsChange(d); clearFieldError("phone"); }}
                error={errors.phone}
              />
              <FieldError message={errors.phone} />
            </div>
            <p className="text-xs text-muted-foreground">Enviaremos um código de verificação para este número</p>
          </div>
        );
      case 4:
        return (
          <PasswordFields
            password={password} confirmPassword={confirmPassword}
            showPassword={showPassword} errors={errors} inputClass={ic}
            onPasswordChange={(v) => { onPasswordChange(v); clearFieldError("password"); }}
            onConfirmChange={(v) => { onConfirmPasswordChange(v); clearFieldError("confirmPassword"); }}
            onToggleShow={onToggleShowPassword}
          />
        );
    }
  } else {
    switch (formStep) {
      case 1:
        return (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Nome de usuário</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => { onUsernameChange(e.target.value); clearFieldError("username"); }}
                  placeholder="Seu nome de usuário"
                  autoFocus
                  className={ic("username", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                />
              </div>
              <FieldError message={errors.username} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { onEmailChange(e.target.value); clearFieldError("email"); }}
                  placeholder="seu@email.com"
                  className={ic("email", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
                />
              </div>
              <FieldError message={errors.email} />
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Telefone / WhatsApp</label>
              <PhoneInput
                countryCode={countryCode}
                onCountryCodeChange={(code) => { onCountryCodeChange(code); clearFieldError("phone"); }}
                phoneDigits={phoneDigits}
                onPhoneDigitsChange={(d) => { onPhoneDigitsChange(d); clearFieldError("phone"); }}
                error={errors.phone}
              />
              <FieldError message={errors.phone} />
            </div>
            <p className="text-xs text-muted-foreground">Enviaremos um código de verificação para este número</p>
          </div>
        );
      case 3:
        return (
          <PasswordFields
            password={password} confirmPassword={confirmPassword}
            showPassword={showPassword} errors={errors} inputClass={ic}
            onPasswordChange={(v) => { onPasswordChange(v); clearFieldError("password"); }}
            onConfirmChange={(v) => { onConfirmPasswordChange(v); clearFieldError("confirmPassword"); }}
            onToggleShow={onToggleShowPassword}
          />
        );
    }
  }

  return null;
};

export default SignupFormFields;
