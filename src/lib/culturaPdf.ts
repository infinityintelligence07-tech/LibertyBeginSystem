import jsPDF from "jspdf";
import logoBegin from "@/assets/logo-begin.png";
import {
  CULTURA_FRASE_FINAL,
  PILARES,
  VALORES_EMPRESARIAIS,
  VALORES_ESCOLHA,
  VALORES_ESSENCIAIS,
  manualSections,
  type CulturaData,
} from "@/lib/cultura";

type RGB = [number, number, number];
const OBSIDIAN: RGB = [10, 10, 8];
const GOLD: RGB = [196, 161, 73];
const SILVER: RGB = [206, 211, 220];
const MUTED: RGB = [110, 115, 125];
const INK: RGB = [36, 36, 40];
const PAPER: RGB = [248, 247, 243];
const LINE: RGB = [214, 214, 220];

const loadImage = (src: string): Promise<{ data: string; width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d")?.drawImage(img, 0, 0);
      resolve({ data: c.toDataURL("image/png"), width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = src;
  });

/**
 * Manual da Cultura em PDF.
 * blank = true gera o modelo para o aluno preencher sozinho depois (perguntas, linhas e os 40 valores).
 */
export async function generateCulturaPdf(d: CulturaData, opts: { blank?: boolean; dateLabel?: string } = {}): Promise<Blob> {
  const blank = !!opts.blank;
  const s = manualSections(d);
  const empresa = d.empresa.trim();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const L = 56;
  const CW = W - L * 2;
  let y = 0;

  let logo: { data: string; width: number; height: number } | null = null;
  try {
    logo = await loadImage(logoBegin);
  } catch {
    logo = null;
  }

  // Capa
  doc.setFillColor(...OBSIDIAN);
  doc.rect(0, 0, W, H, "F");
  if (logo) {
    const maxH = 46;
    const ratio = logo.width / logo.height;
    const dw = Math.min(150, maxH * ratio);
    doc.addImage(logo.data, "PNG", L, 64, dw, dw / ratio);
  }
  doc.setFillColor(...GOLD);
  doc.rect(L, H * 0.42, 48, 3, "F");
  doc.setTextColor(...SILVER);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("CULTURA ORGANIZACIONAL", L, H * 0.42 - 20, { charSpace: 2 });
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(40);
  doc.text("Manual da Cultura", L, H * 0.42 + 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(18);
  doc.setTextColor(...GOLD);
  const capaNome = blank ? "Modelo para preencher" : empresa || "Nossa empresa";
  doc.text(doc.splitTextToSize(capaNome, CW), L, H * 0.42 + 78);
  doc.setFontSize(11);
  doc.setTextColor(...SILVER);
  const frase = doc.splitTextToSize("\u201C" + CULTURA_FRASE_FINAL + "\u201D", CW - 40);
  doc.text(frase, L, H - 130);
  if (opts.dateLabel && !blank) doc.text(opts.dateLabel, L, H - 64);

  // Páginas internas
  const newPage = () => {
    doc.addPage();
    y = 72;
  };
  const ensure = (need: number) => {
    if (y + need > H - 70) newPage();
  };
  const text = (value: string, o: { size?: number; bold?: boolean; color?: RGB; indent?: number; gap?: number } = {}) => {
    const size = o.size ?? 11;
    const indent = o.indent ?? 0;
    doc.setFont("helvetica", o.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...(o.color ?? INK));
    const lines = doc.splitTextToSize(value, CW - indent) as string[];
    const lh = size * 1.42;
    lines.forEach((ln) => {
      ensure(lh);
      doc.text(ln, L + indent, y);
      y += lh;
    });
    y += o.gap ?? 6;
  };
  const writeLines = (n: number, indent = 0) => {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.6);
    for (let i = 0; i < n; i++) {
      ensure(26);
      y += 20;
      doc.line(L + indent, y, L + CW, y);
      y += 6;
    }
    y += 8;
  };
  const pillarHeader = (idx: number) => {
    const p = PILARES[idx];
    newPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...GOLD);
    doc.text("PILAR " + p.numero, L, y, { charSpace: 1.5 });
    y += 30;
    doc.setFontSize(28);
    doc.setTextColor(...OBSIDIAN);
    doc.text(p.nome, L, y);
    y += 24;
    text(p.pergunta, { size: 14, color: MUTED, gap: 10 });
    doc.setFillColor(...GOLD);
    doc.rect(L, y, 36, 2, "F");
    y += 22;
    text(p.descricao, { size: 11, color: INK, gap: 18 });
  };
  const highlight = (value: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    const lines = doc.splitTextToSize(value, CW - 36) as string[];
    const h = lines.length * 21 + 30;
    ensure(h);
    doc.setFillColor(...PAPER);
    doc.roundedRect(L, y, CW, h, 8, 8, "F");
    doc.setFillColor(...GOLD);
    doc.rect(L, y, 3, h, "F");
    doc.setTextColor(...OBSIDIAN);
    let yy = y + 26;
    lines.forEach((ln) => {
      doc.text(ln, L + 20, yy);
      yy += 21;
    });
    y += h + 18;
  };
  const label = (value: string) => text(value.toUpperCase(), { size: 9, bold: true, color: MUTED, gap: 2 });

  // Missão
  pillarHeader(0);
  if (blank) {
    label("O que a empresa faz?");
    writeLines(2);
    label("Para quem faz?");
    writeLines(2);
    label("Qual transformação deseja proporcionar?");
    writeLines(2);
    label("A nossa missão");
    writeLines(3);
  } else highlight(s.missao || "A definir.");

  // Visão
  pillarHeader(1);
  if (blank) {
    label("Onde queremos chegar?");
    writeLines(2);
    label("Em quanto tempo?");
    writeLines(1);
    label("Como vamos saber que chegamos?");
    writeLines(2);
    label("A nossa visão");
    writeLines(3);
  } else highlight(s.visao || "A definir.");

  // Valores
  pillarHeader(2);
  text("Valor sem comportamento não gera credibilidade e não vira cultura.", { size: 12, bold: true, color: OBSIDIAN, gap: 16 });
  if (blank) {
    text("1. Marque " + VALORES_ESCOLHA + " valores que têm a cara da sua empresa.  2. Desses, escolha os " + VALORES_ESSENCIAIS + " essenciais.  3. Escreva, para cada um, o comportamento que mostra esse valor na prática.", { size: 10, color: MUTED, gap: 12 });
    const cols = 2;
    const colW = CW / cols;
    const rows = Math.ceil(VALORES_EMPRESARIAIS.length / cols);
    ensure(rows * 19 + 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    VALORES_EMPRESARIAIS.forEach((v, i) => {
      const c = Math.floor(i / rows);
      const r = i % rows;
      const x = L + c * colW;
      const yy = y + r * 19;
      doc.setDrawColor(...MUTED);
      doc.setLineWidth(0.7);
      doc.rect(x, yy - 8, 9, 9);
      doc.setTextColor(...INK);
      doc.text(i + 1 + ". " + v, x + 16, yy);
    });
    y += rows * 19 + 16;
    for (let i = 0; i < VALORES_ESSENCIAIS; i++) {
      ensure(110);
      label("Valor essencial " + (i + 1));
      writeLines(1);
      label("Na prática, isso significa que nós...");
      writeLines(2);
    }
  } else {
    s.valores.forEach((v, i) => {
      ensure(60);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.setTextColor(...GOLD);
      doc.text(String(i + 1).padStart(2, "0"), L, y);
      doc.setTextColor(...OBSIDIAN);
      doc.text(v.valor, L + 30, y);
      y += 20;
      text("Na prática, isso significa que nós:", { size: 9, bold: true, color: MUTED, indent: 30, gap: 4 });
      v.comportamentos.forEach((c) => text("\u2022  " + c, { size: 11, indent: 30, gap: 2 }));
      y += 14;
    });
    if (!s.valores.length) text("A definir.", { color: MUTED });
  }

  // Rituais
  pillarHeader(3);
  text("A cultura é fortalecida pela repetição. Não basta falar sobre valores uma única vez; é necessário criar momentos em que eles sejam praticados.", { size: 11, color: MUTED, gap: 16 });
  if (blank) {
    for (let i = 0; i < 4; i++) {
      ensure(120);
      label("Ritual " + (i + 1) + "  ·  nome e frequência");
      writeLines(1);
      label("Como acontece e qual valor reforça");
      writeLines(2);
    }
  } else {
    s.rituais.forEach((r) => {
      ensure(70);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...OBSIDIAN);
      doc.text(doc.splitTextToSize(r.nome, CW - 120)[0], L, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...GOLD);
      doc.text(r.frequencia.toUpperCase(), L + CW, y, { align: "right" });
      y += 18;
      if (r.como) text(r.como, { size: 11, gap: 2 });
      if (r.valor) text("Reforça: " + r.valor, { size: 10, color: MUTED, gap: 2 });
      y += 12;
    });
    if (!s.rituais.length) text("A definir.", { color: MUTED });
  }

  // Crenças
  pillarHeader(4);
  if (blank) {
    for (let i = 0; i < 5; i++) {
      label("Acreditamos que...");
      writeLines(1);
    }
  } else {
    s.crencas.forEach((c) => text("\u2014  " + c, { size: 13, color: OBSIDIAN, gap: 10 }));
    if (!s.crencas.length) text("A definir.", { color: MUTED });
  }

  // Fechamento
  newPage();
  y = H * 0.38;
  doc.setFillColor(...GOLD);
  doc.rect(L, y - 30, 48, 3, "F");
  text(CULTURA_FRASE_FINAL, { size: 20, bold: true, color: OBSIDIAN, gap: 20 });
  if (!blank && empresa) text(empresa, { size: 12, color: MUTED });

  // Rodapé
  const pages = doc.getNumberOfPages();
  for (let p = 2; p <= pages; p++) {
    doc.setPage(p);
    const fy = H - 36;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(L, fy - 10, W - L, fy - 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text("Manual da Cultura" + (!blank && empresa ? " \u00B7 " + empresa : "") + "  \u00B7  Begin by Liberty", L, fy);
    doc.text(p - 1 + " / " + (pages - 1), W - L, fy, { align: "right" });
  }

  return doc.output("blob");
}
