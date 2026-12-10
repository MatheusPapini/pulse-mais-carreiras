import type { ReactNode } from "react";
import { PlusDecor } from "./plus-decor";

export function PageHero({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-navy-gradient text-primary-foreground">
      <PlusDecor
        color="amarelo"
        className="absolute -right-2 top-6 w-14 opacity-90 animate-float"
      />
      <PlusDecor
        color="verde"
        className="absolute bottom-4 right-24 hidden w-10 opacity-80 md:block"
      />
      <div className="brand-swoosh -left-24 -top-40 size-80 opacity-40" />
      <div className="container-page relative py-12 md:py-16">
        {eyebrow && <p className="mb-2 text-sm font-medium text-highlight">{eyebrow}</p>}
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
