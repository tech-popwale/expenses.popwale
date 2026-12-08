import { formatINR } from "@/lib/calc";

/** Rupee amount: symbol and digits rendered heavier than body text. */
export function Money({ value, className }: { value: number; className?: string }) {
  const text = formatINR(value);
  const neg = text.startsWith("-");
  const digits = text.replace(/^-?₹\s?/, "");
  return (
    <span className={`money whitespace-nowrap ${className ?? ""}`}>
      {neg && "−"}
      <span className="rupee">₹</span>
      {digits}
    </span>
  );
}
