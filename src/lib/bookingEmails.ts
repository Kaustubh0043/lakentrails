import type { Booking, quote } from "./booking";

const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const contact = "Lake N Trails Reservations · +91 70584 34645 · lakentrailsglamping@gmail.com";
const disclaimer = "This enquiry is not a confirmed reservation or a payment receipt.";

function template(title: string, introduction: string, highlight: string, caption: string, details: string[], closing: string, owner = false) {
  const enquiry = details.length > 0;
  const cta = owner ? "Open dashboard" : enquiry ? "Contact reservations" : "Get verification help";
  const subject = enquiry ? "Lake N Trails enquiry " + highlight : "Lake N Trails email verification help";
  const link = owner ? "https://lakentrails.in/admin" : "mailto:lakentrailsglamping@gmail.com?subject=" + encodeURIComponent(subject);
  const text = ["LAKE N TRAILS · Exotic Glamping", "", title, introduction, "", highlight, caption,
    "", ...details, "", closing, "", cta, link, "", contact, "Adoshi Dam, Khopoli 410203, India"].join("\n");

  const table = 'role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"';
  const eyebrow = "font:600 11px/17px Arial,sans-serif;letter-spacing:2px;text-transform:uppercase";
  const rows = details.map((line, index) => {
    const total = index === details.length - 1;
    const separator = line.includes(" = ") ? " = " : " · ";
    const split = index < 5 ? -1 : line.lastIndexOf(separator);
    const label = split < 0 ? line : line.slice(0, split);
    const value = split < 0 ? "" : line.slice(split + separator.length);
    const style = "padding:13px 0;border-top:1px solid #ccc;font-size:15px;line-height:23px;" +
      (total || index === 0 ? "font-weight:bold;" : "");
    return `<tr><td ${value ? "" : 'colspan="2"'} style="${style}">${escapeHtml(label)}</td>${value ?
      `<td align="right" valign="top" style="${style}padding-left:10px;white-space:nowrap;font-weight:bold;font-size:${total ? 20 : 15}px">${escapeHtml(value)}</td>` : ""}</tr>`;
  }).join("");

  // Keep each foreground and background paired for clients that invert colours.
  // Inline defaults also work in clients that discard the head stylesheet.
  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(title)}</title>
<style>
:root{color-scheme:light dark}
@media (prefers-color-scheme:dark){
  .canvas{background-color:#000!important}
  .paper{background-color:#151515!important;color:#fff!important;border-color:#444!important}
  .panel,.action{background-color:#fff!important;color:#000!important}
  .action a{color:#000!important}
  .muted,.muted a{color:#ccc!important}
  .detail td{border-color:#444!important}
}
@media screen and (max-width:480px){
  .inset{padding-left:18px!important;padding-right:18px!important}
  .detail td{font-size:14px!important}
  .detail tr:last-child td:last-child{font-size:18px!important}
}
</style></head>
<body class="canvas" style="margin:0;background-color:#eee;font-family:Arial,Helvetica,sans-serif">
<table ${table} class="canvas" bgcolor="#eeeeee"><tr><td align="center" style="padding:20px 8px">
<table ${table} class="paper" bgcolor="#ffffff" style="max-width:580px;background-color:#fff;color:#111;border:1px solid #ddd;border-collapse:separate;font:16px/25px Arial,Helvetica,sans-serif">
<tr><td align="center" style="padding:34px 12px 26px">
<img src="cid:resort-mark" width="72" height="72" alt="Lake N Trails" style="display:block;margin:0 auto 16px;border-radius:50%">
<div style="font:normal 18px/26px Georgia,serif;letter-spacing:4px">LAKE N TRAILS</div>
<div style="font:11px/20px Arial,sans-serif;letter-spacing:3px">EXOTIC GLAMPING</div></td></tr>
<tr><td class="inset" align="center" style="padding:0 40px 26px;overflow-wrap:anywhere">
<h1 style="margin:0 0 14px;font:normal 34px/40px Georgia,'Times New Roman',serif">${escapeHtml(title)}</h1>
${escapeHtml(introduction)}</td></tr>
<tr><td class="inset" style="padding:0 40px">
<table ${table} style="table-layout:fixed"><tr><td class="panel" align="center" bgcolor="#000000" style="background-color:#000;color:#fff;padding:24px 12px;border-radius:8px">
<div style="${eyebrow}">${enquiry ? "Enquiry reference" : "One-time code"}</div>
<strong style="display:block;margin:12px 0;${enquiry ? "font:600 16px/24px 'Courier New',monospace;word-break:break-word;overflow-wrap:anywhere" : "font:normal 36px/44px Arial,sans-serif;letter-spacing:6px;padding-left:6px;white-space:nowrap"}">${escapeHtml(highlight)}</strong>
<div style="font:14px/21px Arial,sans-serif">${escapeHtml(caption)}</div>
</td></tr></table></td></tr>
${rows ? `<tr><td class="inset" style="padding:30px 40px 0">
<h2 style="margin:0 0 14px;font:normal 25px/32px Georgia,serif">Your stay</h2>
<table ${table} class="detail" style="border-collapse:collapse;color:inherit;font-family:Arial,sans-serif">${rows}</table></td></tr>` : ""}
<tr><td class="inset" align="center" style="padding:24px 40px;font-size:15px;line-height:24px">${escapeHtml(closing)}</td></tr>
<tr><td align="center" style="padding:0 16px 32px">
<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
<td class="action" align="center" bgcolor="#000000" style="background-color:#000;color:#fff;border-radius:5px;mso-padding-alt:15px 24px">
<a href="${escapeHtml(link)}" style="display:inline-block;padding:15px 24px;font:bold 15px/20px Arial,sans-serif;text-decoration:none;color:#fff">${cta}</a>
</td></tr></table></td></tr>
<tr><td class="muted" align="center" style="border-top:1px solid #ccc;color:#555;padding:24px 12px 30px;font:14px/23px Arial,sans-serif">
<div style="${eyebrow};margin-bottom:8px">Lake N Trails Reservations</div>
<a href="tel:+917058434645" style="color:#555;text-decoration:underline">+91 70584 34645</a><br>
<a href="mailto:lakentrailsglamping@gmail.com" style="color:#555;overflow-wrap:anywhere">lakentrailsglamping@gmail.com</a><br>
Adoshi Dam, Khopoli 410203, India
</td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}

export function ownerEmail(reference: string, pricing: ReturnType<typeof quote>, checkIn: string) {
  return template("New booking enquiry", "A guest has requested a reservation. Sign in to review the enquiry.",
    reference, "Awaiting review", [pricing.packageName, "Arrival · " + checkIn, pricing.duration, pricing.guests],
    "Please check availability before confirming the reservation.", true);
}

export function verificationEmail(code: string) {
  return template("Verify your email", "Enter this code in the Lake N Trails booking portal to continue.",
    code, "Expires in five minutes.", [],
    "Do not share this code, even with resort staff. If you did not request it, you can ignore this email.");
}

export function acknowledgement({ reference, booking, pricing }: {
  reference: string;
  booking: Pick<Booking, "name" | "checkIn" | "checkOut">;
  pricing: ReturnType<typeof quote>;
}) {
  return template("Enquiry received", "Dear " + booking.name + ", thank you for getting in touch. Keep this reference for your enquiry.",
    reference, disclaimer, [pricing.packageName, "Check-in: " + booking.checkIn, "Check-out: " + booking.checkOut,
      pricing.duration, pricing.guests, ...pricing.lines],
    "Availability and final pricing are pending. Holiday and long-weekend rates may differ. Our team will contact you to confirm your reservation and payment details.");
}
