import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, rgb, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import romanAsset from "@/assets/neue-haas-roman.otf.asset.json";
import { CATEGORIES, entryTotal, summarize } from "./calc";
import type { Project } from "./projects";
import { translate, type Language } from "./translations";

const W = 595.28, H = 841.89, M = 42, BOTTOM = 790;
const ink = rgb(0.12, 0.13, 0.15), muted = rgb(0.43, 0.45, 0.48), rule = rgb(0.87, 0.88, 0.9);
const colours = ["#ADC9DE", "#C6B8DC", "#DFC997", "#B8C2CC", "#B5D4CA", "#DEB8AE"];
const amount = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const reportRowHeight = (lines: number) => Math.max(1, lines) * 11 + 8;

export function reportData(project: Project) {
  const summary = summarize(project.project_amount, project.expenses);
  const keys = [...CATEGORIES.map(c => c.key as string), ...new Set(project.expenses.map(e => e.expense_category).filter(k => !CATEGORIES.some(c => c.key === k)))];
  const groups = keys.map((key, index) => ({
    key, label: CATEGORIES.find(c => c.key === key)?.label ?? key,
    rows: project.expenses.filter(e => e.expense_category === key),
    total: summary.byCategory[key] ?? 0, colour: colours[index % colours.length] ?? colours[0]!,
  }));
  return { summary, groups };
}

/** Split even an unbroken item name; measured lines never overflow the column. */
export function wrapReportText(text: string, width: number, measure: (s: string) => number): string[] {
  const result: string[] = [];
  for (const paragraph of text.replace(/\r/g, "").split("\n")) {
    let line = "";
    for (const char of paragraph) {
      if (line && measure(line + char) > width) {
        const space = line.lastIndexOf(" ");
        if (space > 0) { result.push(line.slice(0, space)); line = line.slice(space + 1) + char; }
        else { result.push(line); line = char; }
      } else line += char;
    }
    result.push(line.trimEnd());
  }
  return result.length ? result : [""];
}

function hex(value: string) { return rgb(parseInt(value.slice(1, 3), 16) / 255, parseInt(value.slice(3, 5), 16) / 255, parseInt(value.slice(5, 7), 16) / 255); }

export async function createProjectPdf(project: Project, language: Language): Promise<Blob> {
  const t = (s: string) => translate(language, s);
  const pdf = await PDFDocument.create();
  pdf.setTitle("Expense and profit report");
  pdf.setAuthor(""); pdf.setCreator(""); pdf.setProducer("");
  pdf.registerFontkit(fontkit);
  const url = new URL(romanAsset.url, "https://id-preview--26bd93c8-6b86-4980-ab79-c6f72e998083.lovable.app").href;
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error("Report font could not load");
  // The supplied OTF has CFF outlines: full embedding avoids invalid subset glyph maps.
  const fontBytes = new Uint8Array(await response.arrayBuffer());
  const font = await pdf.embedFont(fontBytes);
  await document.fonts.ready;
  if (language === "gu" || /[^\x00-\x7F]/.test(JSON.stringify(project))) {
    await document.fonts.load('500 16px "Poppins"');
  }
  const { summary: s, groups } = reportData(project);
  let page!: PDFPage;
  let y = 0;
  const pages: PDFPage[] = [];
  // Gujarati and other non-Latin names use browser shaping, preserving joined glyphs.
  const shaped = new Map<string, Awaited<ReturnType<typeof pdf.embedPng>>>();
  const supported = new Set(font.getCharacterSet());
  const unicode = (text: string) => /[\u0A80-\u0AFF]/.test(text) || [...text].some(c => !supported.has(c.codePointAt(0)!));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Report renderer is unavailable");
  const measure = (text: string, size = 10) => {
    if (!unicode(text)) return font.widthOfTextAtSize(text, size);
    ctx.font = `500 ${size}px Poppins, sans-serif`;
    return ctx.measureText(text).width;
  };
  const text = async (value: string, x: number, top: number, size = 10, bold = false, colour = ink, right = false) => {
    if (!value) return;
    const width = measure(value, size);
    const left = right ? x - width : x;
    if (unicode(value)) {
      const key = `${value}|${size}|${bold}|${colour.red}|${colour.green}|${colour.blue}`;
      let image = shaped.get(key);
      if (!image) {
        canvas.width = Math.ceil((width + 2) * 3); canvas.height = Math.ceil(size * 1.7 * 3);
        ctx.scale(3, 3); ctx.font = `${bold ? 700 : 500} ${size}px Poppins, sans-serif`;
        ctx.fillStyle = `rgb(${colour.red * 255},${colour.green * 255},${colour.blue * 255})`;
        ctx.textBaseline = "alphabetic"; ctx.fillText(value, 0, size * 1.25);
        image = await pdf.embedPng(canvas.toDataURL("image/png")); shaped.set(key, image);
      }
      page.drawImage(image, { x: left, y: H - top - size * 1.7, width: image.width / 3, height: image.height / 3 });
    } else {
      page.drawText(value, { x: left, y: H - top - size, size, font, color: colour });
      // Use only the supplied Roman face; a subtle second stroke emphasizes main figures.
      if (bold) page.drawText(value, { x: left + 0.22, y: H - top - size, size, font, color: colour });
    }
  };
  const line = (top: number) => page.drawLine({ start: { x: M, y: H - top }, end: { x: W - M, y: H - top }, thickness: 0.5, color: rule });
  const newPage = async () => {
    page = pdf.addPage([W, H]); pages.push(page); y = M;
    if (pages.length > 1) { await text(t("Expense and profit report"), M, y, 9, true); line(y + 17); y += 26; }
  };
  const ensure = async (height: number) => { if (y + height > BOTTOM) await newPage(); };
  const heading = async (label: string) => { await ensure(50); await text(label, M, y, 11, true); y += 19; };
  await newPage();
  await text(t("Expense and profit report"), M, y, 19, true); y += 28;
  const title = project.project_name || project.client_name;
  for (const part of wrapReportText(title, W - M * 2, v => measure(v, 12))) { await ensure(18); await text(part, M, y, 12); y += 18; }
  const date = new Date(project.project_timestamp).toLocaleDateString(language === "gu" ? "gu-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });
  await text(date, M, y + 2, 9, false, muted); y += 22; line(y); y += 16;

  const col = [M + 6, M + 34, M + 298, M + 391, W - M - 6];
  const tableHeader = async (label: string, continued = false) => {
    await heading(`${t(label)}${continued ? ` · ${t("Continued")}` : ""}`);
    page.drawRectangle({ x: M, y: H - y - 20, width: W - M * 2, height: 20, color: rgb(0.95, 0.95, 0.96) });
    await text("#", col[0]!, y + 4, 9);
    await text(t("Name"), col[1]!, y + 4, 9);
    await text(t("QTY"), col[2]!, y + 4, 9, false, ink, true);
    await text(t("Price"), col[3]!, y + 4, 9, false, ink, true);
    await text(t("Amount"), col[4]!, y + 4, 9, false, ink, true);
    y += 20;
  };
  for (const group of groups) {
    if (!group.rows.length) continue;
    await ensure(65); await tableHeader(group.label);
    for (const [index, row] of group.rows.entries()) {
      let lines = wrapReportText(row.name || t("No name"), 219, v => measure(v, 9));
      let first = true;
      while (lines.length) {
        const desired = reportRowHeight(lines.length);
        const subtotalSpace = index === group.rows.length - 1 ? 22 : 0;
        if (y + Math.min(desired, 620) + subtotalSpace > BOTTOM && y > 130) { await newPage(); await tableHeader(group.label, true); }
        const count = Math.max(1, Math.floor((BOTTOM - y - 8 - subtotalSpace) / 11));
        const chunk = lines.slice(0, count); lines = lines.slice(count);
        const height = reportRowHeight(chunk.length);
        await text(first ? String(index + 1) : "", col[0]!, y + 3, 9, false, muted);
        for (const [i, part] of chunk.entries()) await text(part, col[1]!, y + 3 + i * 11, 9);
        if (first) {
          await text(amount(Number(row.quantity) || 0), col[2]!, y + 3, 9, false, ink, true);
          await text(amount(Number(row.price) || 0), col[3]!, y + 3, 9, false, ink, true);
          await text(amount(entryTotal(row)), col[4]!, y + 3, 9, false, ink, true);
        }
        y += height; line(y); first = false;
        if (lines.length) { await newPage(); await tableHeader(group.label, true); }
      }
    }
    await ensure(22);
    await text(t("Subtotal"), M + 34, y + 5, 9);
    await text(amount(group.total), col[4]!, y + 5, 9, false, ink, true); y += 32;
  }
  if (!project.expenses.length) { await heading(t("Expenses")); await text(t("No entries"), M, y, 10, false, muted); y += 30; }

  const slices = groups.filter(g => g.total > 0);
  const chartSpace = s.totalExpenses > 0 && slices.length ? 65 + Math.max(190, Math.min(slices.length, 18) * 29) : 0;
  // Keep the closing financial block together whenever it fits on a fresh page.
  await ensure(Math.min(700, 125 + (project.project_amount === null ? 35 : 0) + 16 + chartSpace));
  await heading(t("Profit & Loss"));
  const summaryRows: [string, string, boolean][] = [
    [t("Project Amount"), project.project_amount === null ? t("Not provided") : amount(s.projectAmount), false],
    [t("Total Expenses"), amount(s.totalExpenses), false],
    [t(s.netProfit < 0 ? "Net Loss" : "Net Profit"), amount(Math.abs(s.netProfit)), true],
    [t("Profit Margin"), s.margin === null ? t("N/A") : `${s.margin.toFixed(1)}%`, false],
  ];
  for (const [label, value, bold] of summaryRows) {
    await text(label, M, y, bold ? 13 : 10, bold);
    await text(value, W - M, y, bold ? 16 : 11, bold, ink, true); y += bold ? 27 : 20;
  }
  if (project.project_amount === null) {
    await ensure(35);
    for (const part of wrapReportText(t("No project amount recorded; profit is calculated using zero."), W - M * 2, v => measure(v, 9))) {
      await text(part, M, y, 9, false, muted); y += 14;
    }
  }
  y += 16;
  if (s.totalExpenses > 0 && slices.length) {
    // The chart and all legend rows stay together on one page for the six standard categories.
    await ensure(65 + Math.max(190, Math.min(slices.length, 18) * 29));
    await heading(t("Expense breakdown"));
    await text(t("All amounts in INR · percentages of total expenses"), M, y - 3, 9, false, muted); y += 24;
    const cx = M + 88, cy = H - y - 82, radius = 75;
    let angle = -Math.PI / 2;
    for (const slice of slices) {
      const end = angle + (slice.total / s.totalExpenses) * Math.PI * 2;
      const steps = Math.max(2, Math.ceil((end - angle) * 30));
      const points = Array.from({ length: steps + 1 }, (_, i) => { const a = angle + (end - angle) * i / steps; return `${cx + Math.cos(a) * radius} ${H - cy + Math.sin(a) * radius}`; });
      page.drawSvgPath(`M ${cx} ${H - cy} L ${points.join(" L ")} Z`, { x: 0, y: H, color: hex(slice.colour) });
      angle = end;
    }
    page.drawCircle({ x: cx, y: cy, size: 48, color: rgb(1, 1, 1) });
    await text(t("Total Expenses"), cx - measure(t("Total Expenses"), 8) / 2, H - cy - 14, 8, false, muted);
    await text(amount(s.totalExpenses), cx - measure(amount(s.totalExpenses), 12) / 2, H - cy + 3, 12, true);
    let legendTop = y;
    const chartBottom = y + 185;
    for (const slice of slices) {
      if (legendTop + 29 > BOTTOM) { await newPage(); await heading(t("Expense breakdown")); legendTop = y; }
      const top = legendTop;
      page.drawRectangle({ x: M + 193, y: H - top - 9, width: 8, height: 8, color: hex(slice.colour) });
      await text(t(slice.label), M + 208, top, 10);
      await text(`${(slice.total / s.totalExpenses * 100).toFixed(1)}%`, W - M, top, 10, false, ink, true);
      await text(amount(slice.total), M + 208, top + 13, 8, false, muted);
      legendTop += 29;
    }
    y = Math.max(chartBottom, legendTop);
  }
  for (const [index, p] of pages.entries()) {
    page = p; line(H - 35);
    await text(t("All amounts in INR"), M, H - 25, 8, false, muted);
    await text(`${index + 1} / ${pages.length}`, W - M, H - 25, 8, false, muted, true);
  }
  await pdf.flush();
  // fontkit's CFF detection differs across versions. Declare an OTTO container
  // as OpenType/CFF explicitly so strict PDF viewers do not treat it as TrueType.
  if (String.fromCharCode(...fontBytes.slice(0, 4)) === "OTTO") {
    const dict = pdf.context.lookup(font.ref, PDFDict);
    const descendants = dict.lookup(PDFName.of("DescendantFonts"), PDFArray);
    const cid = descendants.lookup(0, PDFDict);
    cid.set(PDFName.of("Subtype"), PDFName.of("CIDFontType0"));
    const descriptor = cid.lookup(PDFName.of("FontDescriptor"), PDFDict);
    const streamRef = descriptor.get(PDFName.of("FontFile2"));
    if (streamRef) {
      descriptor.delete(PDFName.of("FontFile2")); descriptor.set(PDFName.of("FontFile3"), streamRef);
      const stream = pdf.context.lookup(streamRef);
      if (stream instanceof PDFRawStream) stream.dict.set(PDFName.of("Subtype"), PDFName.of("OpenType"));
    }
  }
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
}

export function reportFilename(project: Project) {
  const name = (project.project_name || project.client_name || "project").normalize("NFKC").replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-").trim().slice(0, 80);
  return `${name || "project"}-expenses.pdf`;
}

/** Called synchronously from the ready-state click to preserve mobile user activation. */
export async function deliverReport(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if ((error as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}