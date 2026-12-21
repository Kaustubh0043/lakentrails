export type Guests = {
  adults: number; childrenAbove5: number; childrenBelow5: number;
  infants: number; pets: number; isLargeEvent: boolean;
};
export type Booking = {
  offer?: { id:string; title:string; version:number; weekday:number[]; weekend:number[] };
  name: string; phone: string; email: string; experience: string;
  checkIn: string; checkOut: string; notes: string; guests: Guests;
};

export const notice = "Your booking enquiry is subject to availability. Our team will contact you to confirm your reservation and payment details.";
export const rates = {
  "stay-package": { weekday: [2200, 1100], weekend: [2800, 1400], pet: 400 },
  "day-outing": { weekday: [1500, 700], weekend: [1800, 800], pet: 200 },
};
const day = 86400000;
export const resortToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const totalGuests = (g: Guests) => g.adults + g.childrenAbove5 + g.childrenBelow5 + g.infants;

export function phoneNumber(input: string) {
  if (!/^\+?\d(?:[ -]?\d)*$/.test(input.trim())) return "";
  const number = input.trim().replace(/[ -]/g, "");
  if (/^(?:\+91)?[6-9]\d{9}$/.test(number)) return "+91" + number.slice(-10);
  // Preserve explicit international numbers in E.164 format.
  return /^\+(?!91)[1-9]\d{7,14}$/.test(number) ? number : "";
}

export function emailAddress(input: unknown) {
  const email = typeof input === "string" ? input.trim().toLowerCase() : "";
  return email.length <= 254 && /^[a-z0-9_+.'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ? email : "";
}

function dateValid(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}

export function bookingError(b: Booking, today = resortToday()) {
  if (!b || typeof b.name !== "string" || !b.name.trim() || b.name.length > 100 || /[\x00-\x1f]/.test(b.name))
    return "Enter your name on one line (up to 100 characters).";
  if (!emailAddress(b.email)) return "Enter a valid email address.";
  if (typeof b.phone !== "string" || !phoneNumber(b.phone))
    return "Use 10 mobile digits starting with 6–9, optionally with +91. For other countries include + and the country code.";
  if (typeof b.notes !== "string" || b.notes.length > 1500) return "Use up to 1,500 characters for special requests.";
  if (b.experience !== "day-outing" && b.experience !== "stay-package") return "Select a valid package.";
  if (typeof b.checkIn !== "string" || !dateValid(b.checkIn) || b.checkIn < today)
    return "Choose today or a future check-in date (India time).";
  if (typeof b.checkOut !== "string" || !dateValid(b.checkOut) ||
      (b.experience === "day-outing" ? b.checkOut !== b.checkIn : b.checkOut <= b.checkIn))
    return b.experience === "day-outing" ? "Choose one date for a day visit." : "Choose checkout after check-in.";
  const g = b.guests;
  if (!g || typeof g.isLargeEvent !== "boolean" || ![g.adults,g.childrenAbove5,g.childrenBelow5,g.infants,g.pets]
    .every(n => Number.isSafeInteger(n) && n >= 0 && n < 50) || g.adults < 1)
    return "Select at least one adult and valid whole guest counts.";
  if (totalGuests(g) >= 50) return "Choose Large Event for 50 or more guests.";
  return "";
}

export const rupees = (value: number) => "₹" + value.toLocaleString("en-IN");
export function quote(b: Booking) {
  const isStay = b.experience === "stay-package";
  const packageName = b.offer?.title ?? (isStay ? "Ultimate Stay Package" : "Day Outing Package");
  const tariff = { ...rates[isStay ? "stay-package" : "day-outing"], ...b.offer };
  const units = isStay ? (Date.parse(b.checkOut) - Date.parse(b.checkIn)) / day : 1;
  const duration = isStay ? units + (units === 1 ? " night" : " nights") : "1 day visit";
  const g = b.guests;
  if (g.isLargeEvent) return { packageName, isStay, duration, guests: "50+ guests", lines: ["Group pricing on request"], total: null };

  const guests = "Guests: " + totalGuests(g) + " · Adults: " + g.adults + " · Ages 5–12: " + g.childrenAbove5 +
    " · Under 5 (including infants): " + (g.childrenBelow5 + g.infants);
  let subtotal = 0;
  const lines: string[] = [];
  // Whole weeks always contain three weekend nights (Friday through Sunday).
  let weekends = Math.floor(units / 7) * 3;
  for (let i = 0; i < units % 7; i++) {
    if ([0,5,6].includes((new Date(b.checkIn).getUTCDay() + i) % 7)) weekends++;
  }
  for (const kind of ["weekday","weekend"] as const) {
    const count = kind === "weekday" ? units - weekends : weekends;
    if (!count) continue;
    const [adult, child] = tariff[kind];
    for (const [label, people, rate] of [["Adults", g.adults, adult], ["Ages 5–12", g.childrenAbove5, child]] as const) {
      if (!people) continue;
      const amount = people * rate * count;
      subtotal += amount;
      lines.push(label + " · " + kind + " · " + rupees(rate) + " × " + people + " × " + count +
        (isStay ? (count === 1 ? " night" : " nights") : " visit") + " = " + rupees(amount));
    }
  }
  if (g.childrenBelow5 || g.infants) lines.push("Under 5 · Complimentary");
  if (g.pets) {
    const petTotal = g.pets * tariff.pet;
    subtotal += petTotal;
    lines.push("Pets · " + rupees(tariff.pet) + (isStay ? " per stay" : " per day") +
      " × " + g.pets + " = " + rupees(petTotal));
  }
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;
  lines.push("Subtotal · " + rupees(subtotal), "Estimated GST (5%) · " + rupees(gst), "Estimated grand total · " + rupees(total));
  return { packageName, isStay, duration, guests, lines, subtotal, gst, total };
}
