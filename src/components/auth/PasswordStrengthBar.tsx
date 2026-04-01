import { getPasswordStrength } from "@/lib/authUtils";

const PasswordStrengthBar = ({ password }: { password: string }) => {
  const strength = getPasswordStrength(password);
  if (!password) return null;
  return (
    <div className="space-y-1 mt-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i <= strength.level ? strength.color : "bg-muted"
            }`}
          />
        ))}
      </div>
      <p className={`text-[11px] transition-colors ${
        strength.level <= 1 ? "text-destructive" : strength.level <= 2 ? "text-amber-500" : "text-emerald-600"
      }`}>
        {strength.label}
      </p>
    </div>
  );
};

export default PasswordStrengthBar;
