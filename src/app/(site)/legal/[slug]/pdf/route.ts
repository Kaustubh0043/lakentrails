import { readFile } from "node:fs/promises";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { email, phone, params, getPolicy, statusLabel } from "@/lib/legal";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return params(); }

export async function GET(_: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const policy = getPolicy(slug);
  if (!policy) return new Response(null, { status: 404 });
  const doc = await PDFDocument.create();
  doc.setTitle(policy.title);
  doc.setAuthor("Lake N Trails Exotic Glamping");
  const logo = await doc.embedPng(await readFile(process.cwd() + "/public/images/resort-mark.png"));
  const body = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const title = await doc.embedFont(StandardFonts.TimesRoman);
  const navy = rgb(0.03, 0.08, 0.14);
  const gold = rgb(0.91, 0.81, 0.6);
  const green = rgb(0.09, 0.25, 0.2);
  function newPage() {
    const page = doc.addPage([595, 842]);
    page.drawRectangle({ x: 0, y: 730, width: 595, height: 112, color: navy });
    page.drawImage(logo, { x: 40, y: 758, width: 58, height: 58 });
    page.drawText("L A K E   N   T R A I L S    /    EXOTIC GLAMPING", { x: 112, y: 803, font: bold, size: 10, color: gold });
    page.drawText(policy!.title, { x: 112, y: 773, font: title, size: 22, color: rgb(1,1,1) });
    const dates = statusLabel(policy!);
    const size = Math.min(10.5, 440 / body.widthOfTextAtSize(dates, 1));
    page.drawText(dates, { x: 112, y: 751, font: body, size, color: gold });
    page.drawLine({ start: { x: 44, y: 60 }, end: { x: 550, y: 60 }, color: gold });
    page.drawText(email + "    /    " + phone, { x: 44, y: 38, size: 10, font: body, color: green });
    page.drawText(String(doc.getPageCount()), { x: 538, y: 38, size: 10, font: bold, color: green });
    return page;
  }
  const lineHeight = 16;
  const paragraphGap = 7;
  let page = newPage();
  let y = 690;
  for (const section of policy.sections) {
    const paragraphs = section.items.map(text => {
      const lines = [""];
      for (const word of text.replaceAll("₹", "INR ").split(" ")) {
        const next = (lines[lines.length - 1] + " " + word).trim();
        if (body.widthOfTextAtSize(next, 12) > 505) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      return lines;
    });
    // Keep a section together when it fits on a fresh page.
    const height = 25 + paragraphs.reduce((sum, lines) => sum + lines.length * lineHeight + paragraphGap, 0);
    if (y - Math.min(height, 625) < 65 && y < 690) { page = newPage(); y = 690; }
    page.drawText(section.category, { x: 44, y, size: 14, font: bold, color: green });
    y -= 25;
    for (const lines of paragraphs) {
      if (y - lines.length * lineHeight < 65) { page = newPage(); y = 690; }
      page.drawText(lines.join("\n"), { x: 44, y, size: 12, font: body, lineHeight, color: navy });
      y -= lineHeight * lines.length + paragraphGap;
    }
    y -= 8;
  }
  return new Response(new Uint8Array(await doc.save()), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'attachment; filename="lake-n-trails-' + slug + '.pdf"',
    "X-Robots-Tag": "noindex",
  } });
}
