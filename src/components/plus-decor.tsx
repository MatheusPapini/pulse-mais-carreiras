import plusAmarelo from "@/assets/plus-amarelo.svg";
import plusVerde from "@/assets/plus-verde.svg";
import { cn } from "@/lib/utils";

export function PlusDecor({
  color,
  className,
}: {
  color: "amarelo" | "verde";
  className?: string;
}) {
  return (
    <img
      src={color === "amarelo" ? plusAmarelo : plusVerde}
      alt=""
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    />
  );
}
