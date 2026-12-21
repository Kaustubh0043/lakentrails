"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Calendar, 
  Users, 
  Phone, 
  Mail, 
  User, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  Minus, 
  Plus, 
  ArrowLeft,
  TentTree,
  WavesLadder,
  Utensils, 
  Flame, 
  Mountain,
  PawPrint,
  X, 
  Check, 
  ShieldCheck,
} from "lucide-react";

import Image from "next/image";
import { bookingError, notice, phoneNumber, quote, rates, resortToday, rupees, totalGuests } from "@/lib/booking";
import { usePolicyNotice } from "./PolicyNotice";
import Enquiry, { PolicyLink, requestBooking, whatsappLink } from "./Enquiry";
import { useOffers } from "@/components/layout/Offers";
import { selectedTariff } from "@/lib/management/offers";
function BookingContent() {
  const policyNotice = usePolicyNotice();
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawExperience = searchParams.get("experience") || "camping";
  
  let defaultExp = "stay-package";
  if (!["camping", "stay-package", "stay-glamp", "stay-tent", "pool-party", "wedding", "corporate"].includes(rawExperience)) {
    defaultExp = "day-outing";
  }


  const [step, setStep] = useState<"form" | "confirm">("form");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    checkIn: "",
    checkOut: "",

    experience: /^[a-f0-9-]{36}$/.test(rawExperience) ? rawExperience : defaultExp,
    notes: "",
  });

  const [guestCounts, setGuestCounts] = useState({
    adults: 2,
    childrenAbove5: 0,
    childrenBelow5: 0,
    infants: 0,
    pets: 0,
    isLargeEvent: false,
  });

  const [isGuestDropdownOpen, setIsGuestDropdownOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [tempCheckIn, setTempCheckIn] = useState<Date | null>(null);
  const [tempCheckOut, setTempCheckOut] = useState<Date | null>(null);
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);
  const [currentMonthOffset, setCurrentMonthOffset] = useState(0);
  const [isAmenitiesModalOpen, setIsAmenitiesModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ reference: string; status: string } | null>(null);
  const offers=useOffers().filter(o=>o.kind==="package");
  const selected=offers.find(o=>o.id===formData.experience);
  const dayVisit=selected?!selected.stay:formData.experience==="day-outing";
  const booking = { ...formData, experience:dayVisit?"day-outing":"stay-package", guests: guestCounts, offer:selected?selectedTariff(selected):undefined };
  const tariff = { ...rates[dayVisit ? "day-outing" : "stay-package"], ...booking.offer };
  const atThreshold = totalGuests(guestCounts) >= 49;

  const guestSelectorRef = useRef<HTMLDivElement>(null);
  const today = new Date(resortToday() + "T00:00:00");

  // Click outside to close guest selector popover
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (guestSelectorRef.current && !guestSelectorRef.current.contains(event.target as Node)) {
        setIsGuestDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);


  const getGuestsSummary = () => {
    if (guestCounts.isLargeEvent) return "Large Event (50+ guests)";
    const totalPayingGuests = guestCounts.adults + guestCounts.childrenAbove5;
    const totalFreeGuests = guestCounts.childrenBelow5 + guestCounts.infants;
    const totalGuests = totalPayingGuests + totalFreeGuests;
    
    let summary = `${totalGuests} guest${totalGuests > 1 ? "s" : ""}`;
    if (guestCounts.pets > 0) {
      summary += `, ${guestCounts.pets} pet${guestCounts.pets > 1 ? "s" : ""}`;
    }
    return summary;
  };

  const getDetailedGuestBreakdown = () => {
    if (guestCounts.isLargeEvent) return "Large Event (50+)";
    const parts = [`${guestCounts.adults} Adults`];
    if (guestCounts.childrenAbove5 > 0) {
      parts.push(`${guestCounts.childrenAbove5} Children (5-12y)`);
    }
    if (guestCounts.childrenBelow5 > 0) {
      parts.push(`${guestCounts.childrenBelow5} Children (<5y)`);
    }
    if (guestCounts.infants > 0) {
      parts.push(`${guestCounts.infants} Infants`);
    }
    if (guestCounts.pets > 0) {
      parts.push(`${guestCounts.pets} ${guestCounts.pets === 1 ? "Pet" : "Pets"}`);
    }
    return parts.join(", ");
  };

  const updateGuestCount = (type: "adults" | "childrenAbove5" | "childrenBelow5" | "infants" | "pets", delta: number) => {
    setGuestCounts((prev) => {
      const val = prev[type];
      const newVal = val + delta;
      if ((delta > 0 && (type === "pets" ? newVal >= 50 : totalGuests(prev) >= 49)) || (type === "adults" && newVal < 1)) return prev;
      if (type !== "adults" && newVal < 0) return prev;
      return {
        ...prev,
        [type]: newVal,
        isLargeEvent: false,
      };
    });
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return "";
    const [yyyy, mm, dd] = dateStr.split("-").map(Number);
    const date = new Date(yyyy, mm - 1, dd);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const formatDate = (d: Date | null) => {
    if (!d) return "";
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const date = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${date}`;
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const isDateBetween = (date: Date, start: Date, end: Date) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    return d > s && d < e;
  };

  const getMonthYear = (offset: number) => {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    return {
      month: date.getMonth(),
      year: date.getFullYear(),
    };
  };

  const getMonthName = (offset: number) => {
    const { month, year } = getMonthYear(offset);
    return new Date(year, month, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });
  };

  const handleDateClick = (date: Date) => {
    if (dayVisit) {
      setTempCheckIn(date);
      setTempCheckOut(date);
    } else if (!tempCheckIn || tempCheckOut) {
      setTempCheckIn(date);
      setTempCheckOut(null);
    } else {
      if (date <= tempCheckIn) {
        setTempCheckIn(date);
      } else {
        setTempCheckOut(date);
      }
    }
  };

  const handleDateMouseEnter = (date: Date) => {
    if (tempCheckIn && !tempCheckOut) {
      setHoveredDate(date);
    }
  };

  const handleClearDates = () => {
    setTempCheckIn(null);
    setTempCheckOut(null);
    setHoveredDate(null);
  };

  const handleSaveDates = () => {
    setFormData((prev) => ({
      ...prev,
      checkIn: formatDate(tempCheckIn),
      checkOut: formatDate(tempCheckOut),
    }));
    setIsCalendarOpen(false);
  };

  function toggleCalendar() {
    setIsGuestDropdownOpen(false);
    setTempCheckIn(formData.checkIn ? new Date(formData.checkIn + "T00:00:00") : null);
    setTempCheckOut(formData.checkOut ? new Date(formData.checkOut + "T00:00:00") : null);
    setIsCalendarOpen(!isCalendarOpen);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    if (name === "phone" && !/^\+?[0-9 -]*$/.test(value)) {
      setError("Use digits, spaces, hyphens and an optional leading +.");
      return;
    }
    setError("");
    if (name === "experience") {
      setIsCalendarOpen(false);
      setFormData(prev => ({ ...prev, experience: value, checkOut: value === "day-outing" || offers.find(o=>o.id===value)?.stay===false ? prev.checkIn : "" }));
    } else setFormData(prev => ({ ...prev, [name]: value }));
  }

  function handleProceed(e: React.FormEvent) {
    e.preventDefault();
    const problem = bookingError(booking) || (selected && (!selected.available || (selected.start && (booking.checkIn<selected.start || booking.checkOut>selected.end))) ||
      (!selected && formData.experience!==booking.experience) ? "Choose a package available for these dates." : "");
    setError(problem);
    if (problem) return;
    setFormData(prev => ({ ...prev, email: prev.email.trim(), phone: phoneNumber(prev.phone) }));
    setStep("confirm");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function editBooking() {
    setBusy(true);
    try {
      await requestBooking("reset", booking.email);
      setError("");
      setStep("form");
    } catch {
      setError("Could not reset verification. Please retry before editing.");
    } finally { setBusy(false); }
  }
  const renderMonth = (monthOffset: number) => {
    const { month, year } = getMonthYear(monthOffset);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = new Date(year, month, 1).getDay();
    const days: (Date | null)[] = [];
    
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d));

    const baseToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const daysOfWeek = ["S", "M", "T", "W", "T", "F", "S"];

    return (
      <div className="w-full animate-fade-in space-y-2">
        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-0.5 text-center border-b border-sand/5 pb-1">
          {daysOfWeek.map((day, idx) => (
            <span key={idx} className="text-xs text-sand/80 font-medium font-sans w-full">
              {day}
            </span>
          ))}
        </div>
        
        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-y-1 gap-x-0">
          {days.map((date, idx) => {
            if (!date) return <div key={`empty-${idx}`} className="aspect-square w-full h-full" />;

            const isSelectedStart = tempCheckIn && isSameDay(date, tempCheckIn);
            const isSelectedEnd = tempCheckOut && isSameDay(date, tempCheckOut);
            const isBetween = tempCheckIn && tempCheckOut && isDateBetween(date, tempCheckIn, tempCheckOut);
            const isPast = date < baseToday;
            const hoveredEnd = tempCheckIn && !tempCheckOut && hoveredDate && isDateBetween(date, tempCheckIn, hoveredDate);
            const sameAsHovered = tempCheckIn && !tempCheckOut && hoveredDate && isSameDay(date, hoveredDate);

            let cellBgClass = "";
            let btnClass = "text-sand/80 hover:bg-sand/10 hover:text-white cursor-pointer";

            if (isPast) {
              btnClass = "text-sand/20 cursor-not-allowed";
            } else if (isSelectedStart) {
              btnClass = "bg-sunset text-white font-semibold shadow-md z-10 scale-105";
              if (tempCheckOut) cellBgClass = "bg-gradient-to-r from-transparent to-sunset/15 rounded-l-full";
              else if (hoveredDate && hoveredDate > tempCheckIn) cellBgClass = "bg-gradient-to-r from-transparent to-sunset/10 rounded-l-full";
            } else if (isSelectedEnd) {
              btnClass = "bg-sunset text-white font-semibold shadow-md z-10 scale-105";
              cellBgClass = "bg-gradient-to-r from-sunset/15 to-transparent rounded-r-full";
            } else if (isBetween) {
              btnClass = "text-white font-medium";
              cellBgClass = "bg-sunset/15";
            } else if (hoveredEnd) {
              btnClass = "text-white font-medium";
              cellBgClass = "bg-sunset/10";
            } else if (sameAsHovered) {
              btnClass = "bg-sunset/20 text-white font-medium border border-sunset/50";
              cellBgClass = "bg-gradient-to-r from-sunset/10 to-transparent rounded-r-full";
            }

            return (
              <div key={date.toISOString()} className={`aspect-square w-full h-full relative flex items-center justify-center ${cellBgClass}`}>
                <button
                  type="button"
                  disabled={isPast}
                  onClick={() => handleDateClick(date)}
                  onMouseEnter={() => handleDateMouseEnter(date)}
                  className={`w-7.5 h-7.5 rounded-full flex items-center justify-center text-xs font-sans transition-all duration-150 z-10 ${btnClass}`}
                >
                  {date.getDate()}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Amenities Data matching brochure
  const quickAmenities = [
    { icon: <TentTree className="w-4 h-4 text-sunset" />, name: "Waterproof Tents", desc: "Premium cozy bedding & blankets" },
    { icon: <WavesLadder className="w-4 h-4 text-sunset" />, name: "Infinity Pool", desc: "Open panoramic mountain views" },
    { icon: <Utensils className="w-4 h-4 text-sunset" />, name: "Separate Kitchens", desc: "Strict Veg & Non-Veg prep (No palm oil)" },
    { icon: <Flame className="w-4 h-4 text-sunset" />, name: "Campfire & BBQ", desc: "Lakeside woodfire setups" },
    { icon: <Mountain className="w-4 h-4 text-sunset" />, name: "Adventure Trekking", desc: "Guided trails & local waterfall walk" },
    { icon: <PawPrint className="w-4 h-4 text-sunset" />, name: "Pet-Friendly Stay", desc: "Open shoreline play area lawns" }
  ];

  const detailedAmenities = [
    {
      category: "Stays & Accommodations",
      items: [
        "Premium geodesic glamping domes & waterproof tents",
        "Cozy clean bedding (sheets, pillows, warm blankets)",
        "Clean, modern common washrooms & vanity area",
        "Scenic lakeside view sitouts & premium hammocks",
        "Dedicated charging points inside/near tents"
      ]
    },
    {
      category: "Kitchen & Dining",
      items: [
        "Strictly separate Veg & Non-Veg kitchen spaces",
        "High-quality cooking oils used (Absolutely NO palm oil)",
        "Complimentary High Tea, snacks & morning breakfast",
        "DIY BBQ preparation & dedicated marination service",
        "Delicious à la carte dinner ordering starts at 8:00 PM"
      ]
    },
    {
      category: "Activities & Water Sports",
      items: [
        "Waterfront Kayaking (life jackets mandatory, weather permitting)",
        "Infinity Pool access (4:00 PM - 9:00 PM)",
        "Ice Bath therapy session at the Activity Zone",
        "Scenic Watch Tower for photo-ops & sunset views",
        "Guided mountain trekking & local Adoshi Waterfall visits"
      ]
    },
    {
      category: "Games & Entertainment",
      items: [
        "Table Tennis & Badminton court racket games",
        "Sand Volleyball court & pool games",
        "Creative art & canvas painting sessions",
        "Indoor board games (Uno, playing cards, puzzles, magnetic games)",
        "Lakeside DJ & Music Night setups",
        "Big screen outdoor movie screenings under the stars"
      ]
    },
    {
      category: "Safety & Policies",
      items: [
        "Mandatory life jacket rules for all lake activities",
        "First-aid emergency kit & on-site security guards",
        "Eco-friendly waste management rules",
        "Dedicated safe parking space on premises",
        "Pet-friendly guidelines (special pet meals available on request)"
      ]
    }
  ];

  if (receipt) return (
    <div className="mx-auto max-w-xl px-6 py-16 text-white space-y-5">
      <h1 className="font-serif text-4xl">Enquiry received</h1>
      <p className="break-all">Reference · {receipt.reference}</p>
      <p>{notice}</p>
      <p>{receipt.status === "queued" ? "Your acknowledgement email was queued." :
        "Email dispatch is unconfirmed. Keep your reference and contact us if needed. Please do not resubmit."}</p>
      {receipt.status === "queued" ? <>
        <a className="inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold" href={whatsappLink(booking, receipt.reference)}>Continue on WhatsApp</a>
        <p className="text-sm text-slate-300">WhatsApp opens a draft. You choose when to send it.</p>
      </> : <a className="inline-flex text-[#E8CF99]" href="tel:+917058434645">Call +91 70584 34645</a>}
    </div>
  );
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10 md:py-16 relative z-10 text-[#fcfbf7]">
      
      {/* Back button */}
      {step === "form" && (
        <div className="mb-8 flex justify-start">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2.5 text-xs font-sans uppercase tracking-widest font-semibold text-sand/80 hover:text-sunset transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back To Home
          </button>
        </div>
      )}

      {/* STEP 1: ORIGINAL SPACIOUS FORM LAYOUT */}
      {step === "form" && (
        <div className="space-y-12 max-w-4xl mx-auto">
          
          {/* Header Title */}
          <div className="text-left">
            <span className="text-xs font-sans tracking-[0.3em] text-sunset uppercase mb-2 block font-medium">
              Start Your Journey
            </span>
            <h1 className="text-4xl md:text-5xl font-serif font-light text-white tracking-wide uppercase">
              Begin Your <span className="text-glow-sunset italic font-normal text-sunset">Lakeside Escape</span>
            </h1>
            <p className="text-xs text-sand/80 font-sans tracking-wider uppercase mt-2.5">
              Review your trip and estimated pricing before sending an enquiry.
            </p>
          </div>

          {/* Form Card Container */}
          <form onSubmit={handleProceed} className="bg-[#030f26]/40 border border-sand/15 rounded-2xl p-6 md:p-10 space-y-6 text-left shadow-2xl">
            
            <p className="text-[15px] text-slate-200">Use your own adult contact details for verification and follow-up. For children, enter counts only. Do not include names or identity documents in notes. <PolicyLink slug="privacy">Privacy Policy</PolicyLink></p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand/80" />
                <input
                  type="text"
                  aria-label="Your name" name="name" maxLength={100}
                  placeholder="Your Name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-sm text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-colors placeholder:text-sand/80"
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand/80" />
                <input
                  type="tel"
                  aria-label="Phone number" name="phone" maxLength={30}
                  placeholder="Phone Number"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-sm text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-colors placeholder:text-sand/80"
                />
              </div>
              <div className="relative md:col-span-2">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand/80" />
                <input
                  type="email"
                  aria-label="Email address" name="email"
                  placeholder="Email Address"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-sm text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-colors placeholder:text-sand/80"
                />
              </div>
            </div>

            {/* Dates & Guests Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-4">
              
              {/* Date Input */}
              <div className="space-y-1">
                <label className="block text-xs uppercase tracking-widest text-sand/80 font-bold pl-0.5">Select Dates</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={toggleCalendar} aria-expanded={isCalendarOpen}
                    className="w-full pl-10 pr-4 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-left text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-all cursor-pointer flex items-center h-14"
                  >
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand/80" />
                    <span className="text-[15px] leading-snug">
                      {formData.checkIn ? (
                        <>
                          <span className="text-white font-medium">{formatDateDisplay(formData.checkIn)}</span>
                          {!dayVisit && formData.checkOut && <> to <span className="text-white font-medium">{formatDateDisplay(formData.checkOut)}</span></>}
                        </>
                      ) : (
                        <span className="text-sand/80">{dayVisit ? "Visit date" : "Check-in — Check-out"}</span>
                      )}
                    </span>
                  </button>
 
                  {/* Calendar Dropdown Card */}
                  <AnimatePresence>
                    {isCalendarOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="relative md:absolute md:left-0 md:w-[600px] mt-2 w-full bg-[#080e1a] border border-sand/20 rounded-2xl p-3 shadow-2xl z-10 flex flex-col gap-4"
                      >
                        {/* Unified calendar navigation header - VISIBLE and complete on mobile */}
                        <div className="flex justify-between items-center px-1 border-b border-sand/5 pb-3 w-full">
                          <button aria-label="Previous month"
                            type="button"
                            disabled={currentMonthOffset === 0}
                            onClick={() => setCurrentMonthOffset((p) => p - 1)}
                            className="w-7 h-7 rounded-full border border-sand/15 flex items-center justify-center text-white hover:border-sunset cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          
                          <div className="flex gap-16 md:gap-32">
                            <span className="text-xs font-serif text-white tracking-widest uppercase font-semibold">
                              {getMonthName(currentMonthOffset)}
                            </span>
                            <span className="text-xs font-serif text-white tracking-widest uppercase font-semibold hidden md:block">
                              {getMonthName(currentMonthOffset + 1)}
                            </span>
                          </div>
 
                          <button aria-label="Next month"
                            type="button"
                            onClick={() => setCurrentMonthOffset((p) => p + 1)}
                            className="w-7 h-7 rounded-full border border-sand/15 flex items-center justify-center text-white hover:border-sunset cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
 
                        {/* Month blocks */}
                        <div className="flex flex-col md:flex-row gap-5">
                          <div className="flex-1">
                            {renderMonth(currentMonthOffset)}
                          </div>
                          <div className="flex-1 hidden md:block border-l border-sand/10 pl-5">
                            {renderMonth(currentMonthOffset + 1)}
                          </div>
                        </div>
 
                        <p className="text-sm text-sand">{dayVisit ? "Select a single visit date." : "Checkout must be after check-in."}</p>
                        <div className="flex justify-between items-center border-t border-sand/10 pt-3 mt-2">
                          <button
                            type="button"
                            onClick={handleClearDates}
                            className="text-xs uppercase tracking-widest text-sand/80 hover:text-white transition-colors cursor-pointer"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            disabled={!tempCheckIn || !tempCheckOut} onClick={handleSaveDates}
                            className="px-4 py-2 bg-sunset text-white text-xs uppercase tracking-widest font-semibold rounded-lg hover:bg-[#fd5e53] cursor-pointer"
                          >
                            Apply
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
 
              {/* Guest Count Input */}
              <div className="space-y-1" ref={guestSelectorRef}>
                <label className="block text-xs uppercase tracking-widest text-sand/80 font-bold pl-0.5">Number of Guests</label>
                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={isGuestDropdownOpen} onClick={() => { setIsCalendarOpen(false); setIsGuestDropdownOpen(!isGuestDropdownOpen); }}
                    className="w-full pl-10 pr-10 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-left text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-all cursor-pointer flex items-center justify-between h-14"
                  >
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand/80" />
                    <span className="text-base font-medium text-white">
                      {getGuestsSummary()}
                    </span>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand/80" />
                  </button>
                </div>

                {/* Guest Selector popover */}
                <AnimatePresence>
                  {isGuestDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="relative z-10 mt-2 w-full max-h-[65dvh] overflow-y-auto overscroll-contain bg-[#080e1a] border border-sand/20 rounded-xl p-3 shadow-2xl space-y-4"
                    >
                      {/* Adults Row */}
                      <div className="flex items-center justify-between pb-3 border-b border-sand/5">
                        <div>
                          <h5 className="text-base font-sans font-medium text-white">Adults</h5>
                          <p className="text-xs text-sand/80">Age 13+</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            aria-label="Decrease adults"
                            onClick={() => updateGuestCount("adults", -1)}
                            disabled={guestCounts.adults <= 1 || guestCounts.isLargeEvent}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs text-white font-medium w-4 text-center">
                            {guestCounts.isLargeEvent ? "-" : guestCounts.adults}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase adults"
                            onClick={() => updateGuestCount("adults", 1)}
                            disabled={guestCounts.isLargeEvent || atThreshold}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Children (Ages 5-12) Row */}
                      <div className="flex items-center justify-between pb-3 border-b border-sand/5">
                        <div>
                          <h5 className="text-base font-sans font-medium text-white">Children</h5>
                          <p className="text-xs text-sand/80">Ages 5-12 (Charged)</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            aria-label="Decrease children aged 5 to 12"
                            onClick={() => updateGuestCount("childrenAbove5", -1)}
                            disabled={guestCounts.childrenAbove5 <= 0 || guestCounts.isLargeEvent}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs text-white font-medium w-4 text-center">
                            {guestCounts.isLargeEvent ? "-" : guestCounts.childrenAbove5}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase children aged 5 to 12"
                            onClick={() => updateGuestCount("childrenAbove5", 1)}
                            disabled={guestCounts.isLargeEvent || atThreshold}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Children (Under 5) Row */}
                      <div className="flex items-center justify-between pb-3 border-b border-sand/5">
                        <div>
                          <h5 className="text-base font-sans font-medium text-white">Children</h5>
                          <p className="text-xs text-sand/80">Ages 2–4 (Complimentary)</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            aria-label="Decrease children under 5"
                            onClick={() => updateGuestCount("childrenBelow5", -1)}
                            disabled={guestCounts.childrenBelow5 <= 0 || guestCounts.isLargeEvent}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs text-white font-medium w-4 text-center">
                            {guestCounts.isLargeEvent ? "-" : guestCounts.childrenBelow5}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase children under 5"
                            onClick={() => updateGuestCount("childrenBelow5", 1)}
                            disabled={guestCounts.isLargeEvent || atThreshold}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Infants Row */}
                      <div className="flex items-center justify-between pb-3 border-b border-sand/5">
                        <div>
                          <h5 className="text-base font-sans font-medium text-white">Infants</h5>
                          <p className="text-xs text-sand/80">Under 2</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            aria-label="Decrease infants"
                            onClick={() => updateGuestCount("infants", -1)}
                            disabled={guestCounts.infants <= 0 || guestCounts.isLargeEvent}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs text-white font-medium w-4 text-center">
                            {guestCounts.isLargeEvent ? "-" : guestCounts.infants}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase infants"
                            onClick={() => updateGuestCount("infants", 1)}
                            disabled={guestCounts.isLargeEvent || atThreshold}
                            className="size-8 shrink-0 rounded-full border border-sand/20 flex items-center justify-center text-white hover:border-sunset disabled:opacity-25 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Pets Row */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sand/5">
                        <div className="flex-1 min-w-32">
                          <h5 className="text-base font-medium text-white">Pets</h5>
                          <p className="text-sm text-sand/90">{rupees(tariff.pet)} per pet {dayVisit ? "per day" : "for the entire stay"}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button type="button" aria-label="Decrease pets" disabled={guestCounts.isLargeEvent || !guestCounts.pets}
                            onClick={() => updateGuestCount("pets", -1)}
                            className="grid size-10 place-items-center rounded-full border border-sand/20 text-white disabled:opacity-30">
                            <Minus size={16} />
                          </button>
                          <span aria-live="polite" className="w-6 text-center tabular-nums">{guestCounts.isLargeEvent ? "–" : guestCounts.pets}</span>
                          <button type="button" aria-label="Increase pets" disabled={guestCounts.isLargeEvent || guestCounts.pets >= 49}
                            onClick={() => updateGuestCount("pets", 1)}
                            className="grid size-10 place-items-center rounded-full border border-sand/20 text-white disabled:opacity-30">
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Dropdown Footer: Large Event & Close Button */}
                      {atThreshold && !guestCounts.isLargeEvent && <p className="text-sm text-sand">For 50 or more guests, choose Large Event for custom pricing.</p>}
                      <div className="flex flex-wrap gap-2 items-center justify-between pt-2 border-t border-sand/10">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="isLargeEventPage"
                            checked={guestCounts.isLargeEvent}
                            onChange={(e) => {
                              setGuestCounts((prev) => ({
                                ...prev,
                                isLargeEvent: e.target.checked,
                              }));
                            }}
                            className="w-4 h-4 accent-sunset rounded border-sand/15 bg-[#030f26] cursor-pointer"
                          />
                          <label htmlFor="isLargeEventPage" className="text-[15px] font-medium text-sand/95 cursor-pointer select-none">
                            Large Event (50+)
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsGuestDropdownOpen(false)}
                          className="px-3 py-1.5 bg-sunset hover:bg-[#fd5e53] text-white text-xs font-sans uppercase tracking-widest font-semibold rounded-lg transition-all cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </div>

            {/* Rates Highlight Box */}
            <div className="space-y-2">
              <span className="block text-xs uppercase tracking-widest text-sunset font-bold pl-0.5">Rates & Tariffs</span>
              <div className="bg-sunset/10 border border-sunset/35 rounded-xl p-4.5 flex flex-wrap justify-between items-center gap-4 shadow-md shadow-sunset/5">
                <div className="flex-1 min-w-[145px]">
                  <span className="block text-[15px] uppercase tracking-wide text-sand/80 font-bold mb-1">Weekday Rate</span>
                  <span className="text-xl whitespace-nowrap font-sans text-white font-bold">
                    {rupees(tariff.weekday[0])}
                  </span>
                  <span className="text-sm font-medium text-sand/95"> / {formData.experience === "day-outing" ? "person" : "night"}</span>
                </div>
                <div className="hidden sm:block h-8 border-l border-sand/10" />
                <div className="flex-1 min-w-[145px]">
                  <span className="block text-[15px] uppercase tracking-wide text-sand/80 font-bold mb-1">Weekend Rate</span>
                  <span className="text-xl whitespace-nowrap font-sans text-white font-bold">
                    {rupees(tariff.weekend[0])}
                  </span>
                  <span className="text-sm font-medium text-sand/95"> / {formData.experience === "day-outing" ? "person" : "night"}</span>
                </div>
                <div className="hidden sm:block h-8 border-l border-sand/10" />
                <div className="flex-1 min-w-[145px]">
                  <span className="block text-[15px] uppercase tracking-wide text-sunset font-bold mb-1">Kids (5-12y)</span>
                  <span className="text-base font-semibold text-white block">{rupees(tariff.weekday[1])} weekday · {rupees(tariff.weekend[1])} weekend</span>
                  <span className="text-sm font-medium text-sand/95">(Under 5y is complimentary)</span>
                </div>
              </div>
            </div>

            {/* Experience Select */}
            <div>
              <label className="block text-[15px] uppercase tracking-wide text-sand/80 mb-2">Select Your Experience</label>
              <div className="relative">
                <select
                  aria-label="Select your experience" name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  className="w-full pl-4 pr-10 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-sm text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-colors appearance-none cursor-pointer"
                >
                  {!offers.some(o=>o.id==="day-outing")&&<option value="day-outing" className="bg-[#030a16]">Day Outing Package</option>}
                  {!offers.some(o=>o.id==="stay-package")&&<option value="stay-package" className="bg-[#030a16]">Ultimate Stay Package</option>}
                  {offers.map(o=><option key={o.id} value={o.id} disabled={!o.available}>{o.title}{!o.available?" · Unavailable":""}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-4.5 w-4 h-4 text-sand/80 pointer-events-none" />
              </div>
            </div>

            {/* Quick Amenities Grid inside the form card to guarantee visibility */}
            <div className="pt-4 border-t border-sand/10 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-xs font-sans tracking-[0.12em] text-sunset uppercase font-bold block">
                    Amenities Included
                  </span>
                  <h4 className="text-sm font-serif font-light text-white uppercase tracking-wider mt-0.5">
                    What&apos;s Included in your escape
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAmenitiesModalOpen(true)}
                  className="text-xs uppercase tracking-widest text-sunset hover:text-white underline transition-colors cursor-pointer font-bold font-sans"
                >
                  Show All 25+
                </button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {quickAmenities.map((item, idx) => (
                  <div key={idx} className="flex gap-3.5 items-start group p-3 rounded-xl bg-white/5 border border-sand/5 hover:border-sunset/30 transition-all duration-300">
                    <div className="p-2.5 rounded-lg bg-[#030f26]/60 border border-sand/10 group-hover:border-sunset/40 transition-colors duration-300">
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-white mb-1 group-hover:text-sunset transition-colors">
                        {item.name}
                      </h4>
                      <p className="text-base font-medium text-sand/95 font-sans leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes textarea */}
            <div>
              <textarea
                aria-label="Special requests" name="notes" maxLength={1500}
                placeholder="Tell us about any special requirements, pet stay info, or event details..."
                rows={4}
                value={formData.notes}
                onChange={handleChange}
                className="w-full px-4 py-4 bg-[#030f26]/30 border border-sand/15 rounded-lg text-sm text-white focus:outline-none focus:border-sunset focus:ring-1 focus:ring-sunset transition-colors placeholder:text-sand/80 resize-none"
              />
            </div>

            {error && <p role="alert" className="text-amber-200">{error}</p>}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-4.5 rounded-xl bg-[#c01e45] hover:bg-[#a51638] text-white font-sans tracking-wide font-bold text-[15px] transition-all duration-300 flex items-center justify-center cursor-pointer shadow-lg shadow-[#ff385c]/20"
              >
                Review Booking Enquiry
              </button>
            </div>

          </form>

        </div>
      )}


      {step === "confirm" && (
        <div className="space-y-10 text-left max-w-5xl mx-auto animate-fade-in">
          
          {/* Header Title */}
          <div className="flex items-center gap-4">
            <button
              aria-label="Edit enquiry" disabled={busy} onClick={editBooking}
              className="p-2 hover:bg-white/5 border border-sand/10 hover:border-sand/20 rounded-full text-white cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-3xl font-serif font-light text-white uppercase tracking-wider">
              Review your enquiry
            </h1>
          </div>
          {error && <p role="alert" className="text-amber-200">{error}</p>}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* Left Column: Checkout Inputs & Price Summary */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Trip Selection Details */}
              <div className="bg-[#030f26]/40 border border-sand/15 rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl">
                <h3 className="text-lg font-semibold text-[#E8CF99] border-b border-sand/10 pb-3">Your Trip Details</h3>
                
                <div className="space-y-4 text-base font-medium font-sans">
                  
                  {/* Selected Dates */}
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-white">Dates</h4>
                      <p className="text-sand/80 mt-0.5">
                        {formatDateDisplay(formData.checkIn)}{!dayVisit && " – " + formatDateDisplay(formData.checkOut)} ({quote(booking).duration})
                      </p>
                    </div>
                    <button 
                      disabled={busy} onClick={editBooking}
                      className="min-h-11 px-2 text-sm text-[#E8CF99] font-semibold cursor-pointer hover:underline"
                    >
                      Edit
                    </button>
                  </div>

                  {/* Selected Guests */}
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-white">Guests</h4>
                      <p className="text-sand/80 mt-0.5">{getDetailedGuestBreakdown()}</p>
                    </div>
                    <button 
                      disabled={busy} onClick={editBooking}
                      className="min-h-11 px-2 text-sm text-[#E8CF99] font-semibold cursor-pointer hover:underline"
                    >
                      Edit
                    </button>
                  </div>

                </div>
              </div>

              {/* Personal Info summary */}
              <div className="bg-[#030f26]/40 border border-sand/15 rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl font-sans text-base font-medium">
                <h3 className="text-lg font-semibold text-[#E8CF99] border-b border-sand/10 pb-3">Contact Information</h3>
                <div className="space-y-3.5 text-sand/80">
                  <div className="flex flex-wrap justify-between items-center py-2 border-b border-sand/5">
                    <span className="text-sm uppercase tracking-wide text-sand/80 font-bold">Guest Name</span>
                    <span className="text-white font-semibold text-base break-all">{formData.name}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center py-2 border-b border-sand/5">
                    <span className="text-sm uppercase tracking-wide text-sand/80 font-bold">Email Address</span>
                    <span className="text-white font-semibold text-base break-all">{formData.email}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center py-2 border-b border-sand/5">
                    <span className="text-sm uppercase tracking-wide text-sand/80 font-bold">Phone Number</span>
                    <span className="text-white font-semibold text-base">{formData.phone}</span>
                  </div>
                </div>
                {formData.notes && (
                  <div className="pt-2">
                    <span className="block text-xs uppercase tracking-wider text-sand/80 font-bold">Special Requests</span>
                    <p className="text-white mt-1 text-base [overflow-wrap:anywhere]">&quot;{formData.notes}&quot;</p>
                  </div>
                )}
              </div>

              {/* STAY INFO AND PRICING DETAILS CARD (MOVED HERE TO SHOW FIRST!) */}
              {(() => {
                const pricing = quote(booking);
                return (
                  <div className="bg-[#030f26]/40 border border-sand/15 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl text-base font-medium font-sans text-left">
                    
                    {/* Stay Info Card */}
                    <div className="flex gap-4 items-center border-b border-sand/10 pb-5">
                      <Image width={72} height={72}
                        src={pricing.isStay ? "/images/IMG_8399.webp" : "/images/img3.webp"}
                        alt={pricing.packageName}
                        className="w-18 h-18 rounded-xl object-cover border border-sand/10 flex-shrink-0"
                      />
                      <div className="flex flex-col justify-center min-w-0">
                        <h4 className="text-base font-semibold text-white uppercase tracking-wider leading-snug truncate-2-lines">
                          {pricing.packageName}
                        </h4>

                      </div>
                    </div>

                    {/* Price Details */}
                    <div className="space-y-4">
                      <h4 className="text-[15px] font-bold uppercase tracking-wider text-white">Price Details</h4>
                      
                      <p>{pricing.guests} · {pricing.duration}</p>
                      <div className="space-y-3 tabular-nums text-slate-200">
                        {pricing.lines.map(line => {
                          const total = pricing.total !== null && line === pricing.lines.at(-1);
                          const separator = line.includes(" = ") ? " = " : " · ";
                          const split = line.lastIndexOf(separator);
                          return <div key={line} className={"flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 " +
                            (total ? "border-t border-[#C6A66B]/40 pt-4 font-bold text-[#E8CF99]" : "")}>
                            <span className="min-w-[55%] flex-1">{split < 0 ? line : line.slice(0, split)}</span>
                            {split >= 0 && <span className={"ml-auto whitespace-nowrap font-semibold " + (total ? "text-2xl" : "text-white")}>{line.slice(split + separator.length)}</span>}
                          </div>;
                        })}
                      </div>
                      <p className="text-sm text-sand/90">Holiday and long-weekend rates may differ. Final pricing is subject to review.</p>
                    </div>

                  </div>
                );
              })()}

            </div>

            {/* Right Column: Resort Policies & Consent Action (MODIFIED TO BE AT THE BOTTOM!) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Dedicated Resort Policies Card */}
              <div className="bg-[#030f26]/40 border border-sand/15 rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl">
                <h4 className="text-[15px] font-semibold uppercase tracking-wide text-[#E8CF99] flex items-center gap-1.5 border-b border-sand/10 pb-3">
                  <ShieldCheck className="w-4 h-4" /> Resort Policies{policyNotice.designation}
                </h4>
                <div className="flex flex-col items-start gap-3 text-[15px] leading-relaxed text-slate-200">
                  {policyNotice.cancellation.map(item => <p key={item}>{item}</p>)}
                  {policyNotice.links.map(({ slug, title }) => <PolicyLink key={slug} slug={slug}>{title}</PolicyLink>)}
                </div>
              </div>

              {/* Agreement & Submit Actions */}
              <div className="bg-[#030f26]/40 border border-sand/15 rounded-2xl p-4 sm:p-6 space-y-6 shadow-2xl font-sans">
                
                <Enquiry booking={booking} busy={busy} setBusy={setBusy}
                  onSaved={result => { setReceipt(result); window.scrollTo(0, 0); }} />
              </div>

            </div>

          </div>

        </div>
      )}

      {/* Full Detailed Amenities Modal */}
      <div 
        className={`fixed inset-0 z-[999] flex items-center justify-center p-4 transition-all duration-300 ${
          isAmenitiesModalOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={() => setIsAmenitiesModalOpen(false)}
          className="absolute inset-0 bg-black/85 backdrop-blur-md"
        />
        <div
          className={`w-full max-w-3xl bg-[#030a16] border border-sand/20 rounded-2xl relative z-10 max-h-[92vh] md:max-h-[85vh] flex flex-col overflow-hidden text-left transition-all duration-300 transform ${
            isAmenitiesModalOpen ? "scale-100 translate-y-0" : "scale-95 translate-y-4"
          }`}
        >
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-sunset via-orange-500 to-amber-500" />
          <button aria-label="Close dialog"
            onClick={() => setIsAmenitiesModalOpen(false)}
            className="absolute top-4 right-4 text-sand/65 hover:text-sunset transition-colors p-2 cursor-pointer z-30"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="p-6 pb-4 border-b border-sand/10 flex-shrink-0">
            <h3 className="text-xl md:text-2xl font-serif font-light text-white uppercase tracking-wider">
              What this place <span className="text-sunset italic font-normal">Offers</span>
            </h3>
            <p className="text-xs text-sand/80 font-sans uppercase tracking-widest mt-1">
              Full amenities list & terms as per official brochure
            </p>
          </div>
          <div className="p-6 overflow-y-auto flex-1 space-y-8 pr-4 scrollbar-thin scrollbar-thumb-sand/20">
            {detailedAmenities.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-3.5">
                <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-sunset border-b border-sand/5 pb-1">
                  {group.category}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {group.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="flex gap-2.5 items-start">
                      <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span className="text-base font-medium text-sand/95 font-sans leading-relaxed">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}

// Suspense-wrapped Page Export
export default function BookingPage() {
  return (
    <div className="bg-[#030a16] text-[#fcfbf7] min-h-screen relative overflow-hidden">
      
      {/* Background Soft Glows */}
      <div className="absolute top-[10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-sunset/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-luxury-teal/5 blur-[150px] pointer-events-none" />

      {/* Booking Header */}
      <header className="relative z-10 w-full border-b border-sand/5 bg-[#030a16]/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-5 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-3 group">
            <Image width={28} height={28}
              src="/images/logo.webp" 
              className="w-7 h-7 object-contain rounded-full group-hover:scale-105 transition-transform duration-500" 
              alt="Lake N Trails Logo" 
            />
            <span className="text-sm font-serif uppercase tracking-[0.1em] sm:tracking-[0.35em] text-[#fcfbf7] font-semibold">
              Lake N Trails
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-xs font-sans font-semibold uppercase tracking-wide text-sand/80">
              Booking Portal
            </span>
          </div>
        </div>
      </header>

      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center text-sm font-sans tracking-widest uppercase text-sand/80">
          <h1>Lake N Trails booking enquiry</h1>
          Loading Booking Portal...
        </div>
      }>
        <BookingContent />
      </Suspense>



    </div>
  );
}
