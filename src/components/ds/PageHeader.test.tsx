import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { PageHeader } from "@/components/ds/PageHeader";
import { toTitleCase } from "@/lib/formatName";

function mount(node: ReactNode) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => {
    root.render(<MemoryRouter>{node}</MemoryRouter>);
  });
  return el;
}

describe("mês em português", () => {
  it("deixa a preposição de minúscula", () => {
    expect(toTitleCase("dezembro de 2026")).toBe("Dezembro de 2026");
  });
});

describe("PageHeader", () => {
  it("aplica o gradiente só quando o título é texto", () => {
    const el = mount(<PageHeader size="large" title="Olá, Ana" />);
    const h1 = el.querySelector("h1");
    expect(h1?.className).toContain("silver-gradient-text");
  });

  it("não coloca foto ou overflow dentro do gradiente", () => {
    const el = mount(
      <PageHeader
        size="large"
        title={
          <span>
            <button type="button" className="overflow-hidden">foto</button>
            <span>Maria Clara de Souza</span>
          </span>
        }
      />,
    );
    const h1 = el.querySelector("h1");
    expect(h1?.className).not.toContain("silver-gradient-text");
    expect(h1?.querySelector(".overflow-hidden")).toBeTruthy();
  });

  it("empilha título e ações no mobile e alinha em linha no desktop", () => {
    const el = mount(<PageHeader title="Painel geral" actions={<button type="button">Visão geral</button>} />);
    const header = el.querySelector("header");
    expect(header?.className).toContain("flex-col");
    expect(header?.className).toContain("lg:flex-row");
  });
});
