import { Eye, EyeOff, Lock } from "lucide-react";
import FieldError from "./FieldError";
import PasswordStrengthBar from "./PasswordStrengthBar";
import type { FieldErrors } from "@/lib/authUtils";

interface PasswordFieldsProps {
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  errors: FieldErrors;
  inputClass: (field: keyof FieldErrors, base: string) => string;
  onPasswordChange: (v: string) => void;
  onConfirmChange: (v: string) => void;
  onToggleShow: () => void;
  showStrength?: boolean;
}

const PasswordFields = ({
  password, confirmPassword, showPassword, errors,
  inputClass, onPasswordChange, onConfirmChange, onToggleShow,
  showStrength = true,
}: PasswordFieldsProps) => (
  <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">Senha</label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          placeholder="••••••••"
          autoFocus
          className={inputClass("password", "w-full pl-10 pr-10 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <FieldError message={errors.password} />
      {showStrength && <PasswordStrengthBar password={password} />}
    </div>

    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">Confirmar senha</label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => onConfirmChange(e.target.value)}
          placeholder="••••••••"
          className={inputClass("confirmPassword", "w-full pl-10 pr-4 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all")}
        />
      </div>
      <FieldError message={errors.confirmPassword} />
    </div>
  </div>
);

export default PasswordFields;
