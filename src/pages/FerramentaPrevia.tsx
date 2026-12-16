import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FileQuestion } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { EmptyState, PageContainer } from "@/components/ds";
import { ToolWizard } from "@/components/tools/ToolWizard";
import { BrandBookWorkspace } from "@/components/brandbook/BrandBookWorkspace";
import { CulturaWorkspace } from "@/components/cultura/CulturaWorkspace";
import { DIAGNOSTICO_BEGIN_SLUG, type Answers } from "@/lib/diagnosticoBegin";
import { BRAND_BOOK_SLUG, emptyBrandBook, type BrandBookData } from "@/lib/brandBook";
import { CULTURA_SLUG, emptyCultura, type CulturaData } from "@/lib/cultura";

const PREVIA = "Prévia. Nada é salvo.";

const FerramentaPreviaPage = ({ role = "mentor" }: { role?: "mentor" | "admin" }) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const base = role === "admin" ? "/admin/ferramentas" : "/mentor/ferramentas";
  const [answers, setAnswers] = useState<Answers>({});
  const [brand, setBrand] = useState<BrandBookData>(() => emptyBrandBook());
  const [cultura, setCultura] = useState<CulturaData>(() => emptyCultura());

  if (slug === DIAGNOSTICO_BEGIN_SLUG) {
    return (
      <ToolWizard
        demo
        title="Mapeamento do Negócio"
        subtitle={PREVIA}
        resultLabel="Prévia"
        answers={answers}
        onChange={(qid, value) => setAnswers((prev) => ({ ...prev, [qid]: value }))}
        onExit={() => navigate(base)}
      />
    );
  }

  if (slug === BRAND_BOOK_SLUG) {
    return (
      <BrandBookWorkspace
        mode="preview"
        data={brand}
        onPatch={(fn) => setBrand((current) => fn(current))}
        subtitle={PREVIA}
        onExit={() => navigate(base)}
      />
    );
  }

  if (slug === CULTURA_SLUG) {
    return (
      <CulturaWorkspace
        mode="preview"
        data={cultura}
        onPatch={(fn) => setCultura((current) => fn(current))}
        subtitle={PREVIA}
        onExit={() => navigate(base)}
      />
    );
  }

  return (
    <AppLayout role={role}>
      <PageContainer variant="narrow">
        <EmptyState
          icon={FileQuestion}
          title="Prévia indisponível"
          description="Esta ferramenta ainda não tem uma tela para abrir sem aluno."
          action={
            <Button variant="outline" onClick={() => navigate(base)}>
              Voltar para ferramentas
            </Button>
          }
        />
      </PageContainer>
    </AppLayout>
  );
};

export default FerramentaPreviaPage;
