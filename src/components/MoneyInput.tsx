import { IMaskInput } from "react-imask";

// Campo de valor em Real: aceita só números, usa vírgula para os centavos e ponto para os milhares
// (ex.: 1.234,50). Ao sair do campo, completa os centavos (12 -> 12,00). Digitar ponto vira vírgula.
// Para ler e preencher o valor, use parseMoney e toMoneyInput (services/orderFormat).

interface MoneyInputProps {
  id?: string;
  className?: string;
  value: string;                     // valor no formato exibido (ex.: "1.234,50")
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

export default function MoneyInput({ value, onChange, ...props }: MoneyInputProps) {
  return (
    <IMaskInput
      {...props}
      mask={Number}
      scale={2}
      radix=","
      mapToRadix={["."]}
      thousandsSeparator="."
      padFractionalZeros
      normalizeZeros
      min={0}
      max={9999999.99}
      inputMode="decimal"
      value={value}
      onAccept={(masked: string) => onChange(masked)}
    />
  );
}
