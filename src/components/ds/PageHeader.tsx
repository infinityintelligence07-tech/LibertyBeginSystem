import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/ds/IconButton";

interface PageHeaderProps {
  /** Rótulo pequeno acima do título (Primeira maiúscula, sem caixa alta). Ex.: "Etapa 2 de 6" */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** `true` volta uma página; string navega para a rota; função customiza. */
  back?: boolean | string | (() => void);
  /** Ações à direita (Button, StatusPill...). */
  actions?: ReactNode;
  /** `display` = título de página (28px). `large` = saudação/hero (34px, com gradiente). */
  size?: "display" | "large";
  className?: string;
}

/** Único lugar onde existe `h1` em uma página. */
export const PageHeader = ({ eyebrow, title, description, back, actions, size = "display", className }: PageHeaderProps) => {
  const navigate = useNavigate();
  const handleBack = () => {
    if (typeof back === "function") return back();
    if (typeof back === "string") return navigate(back);
    navigate(-1);
  };

  // Gradiente só em título de texto. Um filho com overflow (foto, reticências)
  // dentro de background-clip:text derruba a aba do Safari no iPhone.
  const gradientTitle = size === "large" && typeof title === "string";

  return (
    <header className={cn("flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4", className)}>
      <div className="flex items-start gap-2 min-w-0 w-full lg:flex-1">
        {back !== undefined && back !== false && (
          <IconButton aria-label="Voltar" onClick={handleBack} className="-ml-2 mt-0.5 shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </IconButton>
        )}
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="ds-kicker mb-1 break-words">{eyebrow}</p>}
          <h1
            className={cn(
              "text-foreground break-words",
              size === "large"
                ? "text-[28px] md:text-[34px] font-bold leading-[1.15] tracking-[var(--ds-tracking-large-title)]"
                : "text-[24px] md:text-[28px] font-semibold leading-[1.2] tracking-[var(--ds-tracking-display)]",
              gradientTitle && "silver-gradient-text",
            )}
          >
            {title}
          </h1>
          {description && <p className="text-sm text-muted-foreground mt-1 leading-relaxed break-words">{description}</p>}
        </div>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 w-full min-w-0 lg:w-auto lg:max-w-none lg:shrink-0 lg:justify-end lg:pt-0.5">
          {actions}
        </div>
      )}
    </header>
  );
};

interface SectionHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  /** Nível semântico do título (padrão h2). */
  as?: "h2" | "h3";
}

/** Título de seção dentro da página (22px) ou de card (17px). */
export const SectionHeader = ({ title, description, actions, className, as = "h2" }: SectionHeaderProps) => {
  const Tag = as;
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0">
        <Tag
          className={cn(
            "text-foreground break-words",
            as === "h2"
              ? "text-[19px] md:text-[22px] font-bold leading-tight tracking-[var(--ds-tracking-title)]"
              : "text-[17px] font-semibold leading-tight tracking-[var(--ds-tracking-title-sm)]",
          )}
        >
          {title}
        </Tag>
        {description && <p className="text-sm text-muted-foreground mt-0.5 break-words">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 min-w-0 sm:shrink-0 sm:justify-end">{actions}</div>}
    </div>
  );
};
