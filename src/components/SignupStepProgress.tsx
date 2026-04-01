import { Check } from "lucide-react";

interface SignupStepProgressProps {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
}

const DEFAULT_LABELS = ["Identificação", "Contato", "Segurança"];
const stepEncouragement: Record<number, string> = {
  2: "Quase lá!",
  3: "Último passo!",
  4: "Último passo!",
};

const SignupStepProgress = ({ currentStep, totalSteps, labels }: SignupStepProgressProps) => {
  const stepLabels = labels || DEFAULT_LABELS;

  return (
    <div className="space-y-2 py-2">
      <div className="flex items-start">
        {Array.from({ length: totalSteps }, (_, i) => {
          const step = i + 1;
          const isCompleted = currentStep > step;
          const isActive = currentStep === step;
          return (
            <div key={step} className="flex items-start flex-1">
              <div className="flex flex-col items-center flex-1 relative">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 shrink-0 ${
                    isCompleted
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : isActive
                      ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                      : "bg-muted text-muted-foreground border border-border"
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4" /> : step}
                </div>
                <span
                  className={`text-[11px] mt-1.5 transition-colors whitespace-nowrap ${
                    isActive ? "text-primary font-semibold" : isCompleted ? "text-foreground font-medium" : "text-muted-foreground"
                  }`}
                >
                  {stepLabels[i] || `Passo ${step}`}
                </span>
              </div>
              {i < totalSteps - 1 && (
                <div
                  className={`h-[2px] flex-1 mt-[18px] -mx-1 transition-colors duration-300 rounded-full ${
                    currentStep > step ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {currentStep > 1 && (
        <p className="text-xs text-primary font-medium text-center animate-in fade-in duration-300">
          {stepEncouragement[currentStep] || ""}
        </p>
      )}
    </div>
  );
};

export default SignupStepProgress;
