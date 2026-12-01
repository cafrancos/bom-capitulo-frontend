import DatePicker, { registerLocale } from "react-datepicker";
import { ptBR } from "date-fns/locale/pt-BR";
import "react-datepicker/dist/react-datepicker.css";

// Calendário em português, independentemente do idioma do navegador
// (o calendário nativo do <input type="date"> segue o idioma do navegador/Windows)
registerLocale("pt-BR", ptBR);

interface DateFieldProps {
  id: string;
  className?: string;
  value: string;                      // data no formato AAAA-MM-DD (o mesmo enviado para a API)
  onChange: (value: string) => void;
}

const pad = (value: number) => String(value).padStart(2, "0");

// "2026-03-01" -> Date (meia-noite no horário local, sem deslocamento de fuso)
function toDate(value: string): Date | null {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : null;
}

// Date -> "2026-03-01"
function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default function DateField({ id, className, value, onChange }: DateFieldProps) {
  return (
    <DatePicker
      id={id}
      className={className}
      locale="pt-BR"
      dateFormat="dd/MM/yyyy"
      placeholderText="dd/mm/aaaa"
      selected={toDate(value)}
      // enquanto a data digitada está incompleta o componente devolve null: mantém a anterior
      onChange={(date: Date | null) => { if (date) onChange(toIsoDate(date)); }}
      showMonthDropdown
      showYearDropdown
      dropdownMode="select"
      todayButton="Hoje"
      // aceita a data só quando completa (evita consultar o ano "2" enquanto se digita "2026")
      strictParsing
      autoComplete="off"
    />
  );
}
