export const signals = ["view","visit","whatsapp","verified","booking","trailmate","requested"] as const;
export const sources = ["Direct / unknown","Internal","Google","Instagram","WhatsApp","Search","Social","Referral"];
export const devices = ["Mobile","Tablet","Desktop"];
export const paths = ["/","/about","/experiences","/packages","/events","/gallery","/book","/contact","/legal","/other"];
export const consentKey="lnt-privacy-v2";
export const consentCookie="__Host-lnt-metrics";
export const productionHosts=["lakentrails.in","www.lakentrails.in"];
export const automated=/bot|spider|crawler|headless|lighthouse|playwright|selenium|puppeteer|monitoring|curl\/|wget\//i;
export function referral(host:string,site:string,tag:string|null) {
  if(tag && /^(instagram|google|whatsapp)$/i.test(tag))return sources.find(s=>s.toLowerCase()===tag.toLowerCase())!;
  if(!host)return sources[0];
  if(host===site)return "Internal";
  if(/(^|\.)google\.(com|co\.in|in)$/.test(host))return "Google";
  if(/(^|\.)instagram\.com$/.test(host))return "Instagram";
  if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(host))return "WhatsApp";
  if(/(^|\.)(bing|duckduckgo)\.com$/.test(host))return "Search";
  if(/(^|\.)(facebook\.com|youtube\.com|t\.co)$/.test(host))return "Social";
  return "Referral";
}
export function eligibleBrowser(){
  return productionHosts.includes(location.hostname) && location.protocol==="https:" &&
    !location.pathname.startsWith("/admin")&&!navigator.webdriver&&!automated.test(navigator.userAgent);
}
export function measure(signal: typeof signals[number]) {
  try {
    if (!document.querySelector("[data-approved-metrics]")||!eligibleBrowser())return;
    const choice = JSON.parse(localStorage.getItem(consentKey) || "null");
    if(choice?.version!==2||choice.firstParty!==true||choice.analytics!==true)return;
    const page = "/" + location.pathname.split("/")[1];
    const host = document.referrer && new URL(document.referrer).hostname;
    const source=signal==="visit"?referral(host,location.hostname,new URLSearchParams(location.search).get("utm_source")):"Internal";
    const device = devices[innerWidth < 640 ? 0 : innerWidth < 1024 ? 1 : 2];
    void fetch("/api/metrics", { method:"POST", headers:{"Content-Type":"application/json"},
      credentials:"same-origin", keepalive:true, referrerPolicy:"origin",
      body:JSON.stringify({ consent:true, signal, source, device, page:paths.includes(page)?page:"/other" })
    }).catch(()=>{});
  } catch { /* Optional analytics must not interfere with the website. */ }
}