import React, { useState, useRef, useEffect } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface CountryConfig {
  code: string;
  iso: string;
  name: string;
  flag: string;
  mask: string;
  minDigits: number;
  maxDigits: number;
}

export const COUNTRIES: CountryConfig[] = [
  { code: "55", iso: "BR", name: "Brasil", flag: "🇧🇷", mask: "(##) #####-####", minDigits: 10, maxDigits: 11 },
  { code: "1", iso: "US", name: "Estados Unidos", flag: "🇺🇸", mask: "(###) ###-####", minDigits: 10, maxDigits: 10 },
  { code: "351", iso: "PT", name: "Portugal", flag: "🇵🇹", mask: "### ### ###", minDigits: 9, maxDigits: 9 },
  { code: "34", iso: "ES", name: "Espanha", flag: "🇪🇸", mask: "### ## ## ##", minDigits: 9, maxDigits: 9 },
  { code: "44", iso: "GB", name: "Reino Unido", flag: "🇬🇧", mask: "#### ######", minDigits: 10, maxDigits: 11 },
  { code: "33", iso: "FR", name: "França", flag: "🇫🇷", mask: "# ## ## ## ##", minDigits: 9, maxDigits: 9 },
  { code: "49", iso: "DE", name: "Alemanha", flag: "🇩🇪", mask: "### #######", minDigits: 10, maxDigits: 12 },
  { code: "39", iso: "IT", name: "Itália", flag: "🇮🇹", mask: "### ### ####", minDigits: 9, maxDigits: 10 },
  { code: "54", iso: "AR", name: "Argentina", flag: "🇦🇷", mask: "## ####-####", minDigits: 10, maxDigits: 10 },
  { code: "56", iso: "CL", name: "Chile", flag: "🇨🇱", mask: "# #### ####", minDigits: 9, maxDigits: 9 },
  { code: "57", iso: "CO", name: "Colômbia", flag: "🇨🇴", mask: "### ### ####", minDigits: 10, maxDigits: 10 },
  { code: "52", iso: "MX", name: "México", flag: "🇲🇽", mask: "## #### ####", minDigits: 10, maxDigits: 10 },
  { code: "51", iso: "PE", name: "Peru", flag: "🇵🇪", mask: "### ### ###", minDigits: 9, maxDigits: 9 },
  { code: "598", iso: "UY", name: "Uruguai", flag: "🇺🇾", mask: "## ### ###", minDigits: 8, maxDigits: 8 },
  { code: "595", iso: "PY", name: "Paraguai", flag: "🇵🇾", mask: "### ######", minDigits: 9, maxDigits: 9 },
  { code: "591", iso: "BO", name: "Bolívia", flag: "🇧🇴", mask: "#### ####", minDigits: 8, maxDigits: 8 },
  { code: "593", iso: "EC", name: "Equador", flag: "🇪🇨", mask: "## ### ####", minDigits: 9, maxDigits: 9 },
  { code: "58", iso: "VE", name: "Venezuela", flag: "🇻🇪", mask: "### ### ####", minDigits: 10, maxDigits: 10 },
  { code: "81", iso: "JP", name: "Japão", flag: "🇯🇵", mask: "##-####-####", minDigits: 10, maxDigits: 11 },
  { code: "82", iso: "KR", name: "Coreia do Sul", flag: "🇰🇷", mask: "##-####-####", minDigits: 10, maxDigits: 11 },
  { code: "86", iso: "CN", name: "China", flag: "🇨🇳", mask: "### #### ####", minDigits: 11, maxDigits: 11 },
  { code: "91", iso: "IN", name: "Índia", flag: "🇮🇳", mask: "##### #####", minDigits: 10, maxDigits: 10 },
  { code: "971", iso: "AE", name: "Emirados Árabes", flag: "🇦🇪", mask: "## ### ####", minDigits: 9, maxDigits: 9 },
  { code: "27", iso: "ZA", name: "África do Sul", flag: "🇿🇦", mask: "## ### ####", minDigits: 9, maxDigits: 9 },
  { code: "234", iso: "NG", name: "Nigéria", flag: "🇳🇬", mask: "### ### ####", minDigits: 10, maxDigits: 10 },
  { code: "244", iso: "AO", name: "Angola", flag: "🇦🇴", mask: "### ### ###", minDigits: 9, maxDigits: 9 },
  { code: "258", iso: "MZ", name: "Moçambique", flag: "🇲🇿", mask: "## ### ####", minDigits: 9, maxDigits: 9 },
  { code: "238", iso: "CV", name: "Cabo Verde", flag: "🇨🇻", mask: "### ## ##", minDigits: 7, maxDigits: 7 },
  { code: "61", iso: "AU", name: "Austrália", flag: "🇦🇺", mask: "### ### ###", minDigits: 9, maxDigits: 9 },
  { code: "1", iso: "CA", name: "Canadá", flag: "🇨🇦", mask: "(###) ###-####", minDigits: 10, maxDigits: 10 },
];

function applyMask(digits: string, mask: string, maxDigits: number): string {
  const limited = digits.slice(0, maxDigits);
  let result = "";
  let digitIndex = 0;
  for (let i = 0; i < mask.length && digitIndex < limited.length; i++) {
    if (mask[i] === "#") {
      result += limited[digitIndex++];
    } else {
      result += mask[i];
      // If next char in input would go to a separator, add it
    }
  }
  // If digits exceed mask length, append remaining
  if (digitIndex < limited.length) {
    result += limited.slice(digitIndex);
  }
  return result;
}

interface PhoneInputProps {
  countryCode: string;
  onCountryCodeChange: (code: string) => void;
  phoneDigits: string;
  onPhoneDigitsChange: (digits: string) => void;
  error?: string;
  className?: string;
}

const PhoneInput: React.FC<PhoneInputProps> = ({
  countryCode,
  onCountryCodeChange,
  phoneDigits,
  onPhoneDigitsChange,
  error,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 100);
    } else {
      setSearch("");
    }
  }, [open]);

  const filtered = search
    ? COUNTRIES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.code.includes(search) ||
          c.iso.toLowerCase().includes(search.toLowerCase())
      )
    : COUNTRIES;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    onPhoneDigitsChange(raw.slice(0, selectedCountry.maxDigits));
  };

  const formattedPhone = applyMask(phoneDigits, selectedCountry.mask, selectedCountry.maxDigits);
  const placeholder = selectedCountry.mask.replace(/#/g, "9");

  return (
    <div className={cn("flex gap-1.5", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex items-center gap-1 px-2.5 py-2.5 text-sm bg-background border rounded-md hover:bg-accent/50 transition-colors shrink-0 min-w-[90px]",
              error ? "border-destructive" : "border-border"
            )}
          >
            <span className="text-base leading-none">{selectedCountry.flag}</span>
            <span className="text-foreground text-xs font-medium">+{selectedCountry.code}</span>
            <ChevronsUpDown className="w-3 h-3 text-muted-foreground ml-0.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0" align="start">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar país..."
              className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum país encontrado</p>
            ) : (
              filtered.map((country) => (
                <button
                  key={`${country.iso}-${country.code}`}
                  type="button"
                  onClick={() => {
                    onCountryCodeChange(country.code);
                    onPhoneDigitsChange("");
                    setOpen(false);
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-accent/50 transition-colors text-left"
                >
                  <span className="text-base leading-none">{country.flag}</span>
                  <span className="text-foreground flex-1 truncate">{country.name}</span>
                  <span className="text-muted-foreground text-xs">+{country.code}</span>
                  {country.code === countryCode && country.iso === selectedCountry.iso && (
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      <input
        type="tel"
        value={formattedPhone}
        onChange={handlePhoneChange}
        placeholder={placeholder}
        className={cn(
          "flex-1 px-3 py-2.5 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:border-transparent transition-all",
          error ? "border-destructive focus:ring-destructive" : "border-border focus:ring-ring"
        )}
      />
    </div>
  );
};

export default PhoneInput;
