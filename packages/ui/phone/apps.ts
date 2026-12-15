/** The 14 phone apps (spec 8.3) with original icon artwork ported from the prototype. */
import type { AppId, Scene } from "@mafoh/simulation/types";

export interface PhoneApp { id: AppId; name: string; bg: string; svg: string }

const G = (a: string, b: string, dir = "180deg") => `linear-gradient(${dir},${a},${b})`;

export const APPS: PhoneApp[] = [
  { id: "chats", name: "Doochat", bg: G("#3FE07A", "#12A24A"), svg: '<path d="M12 4.2c-4.5 0-8 3-8 6.9 0 2.2 1.1 4.1 2.9 5.4L6 20l3.9-2c.7.2 1.4.3 2.1.3 4.5 0 8-3 8-6.9S16.5 4.2 12 4.2z" fill="#fff"/><circle cx="8.6" cy="11.2" r="1.15" fill="#14A54C"/><circle cx="12" cy="11.2" r="1.15" fill="#14A54C"/><circle cx="15.4" cy="11.2" r="1.15" fill="#14A54C"/>' },
  { id: "social", name: "Social media", bg: G("#FFB443", "#FF4F3A"), svg: '<rect x="4" y="7" width="16" height="12" rx="3.2" fill="#fff"/><path d="M9 7l1.2-2h3.6L15 7z" fill="#fff"/><circle cx="12" cy="13" r="3.6" fill="#FF6A3A"/><circle cx="12" cy="13" r="2" fill="#FFE2D3"/><path d="M17.6 2.6c-.7-.7-1.8-.6-2.3.2-.5-.8-1.6-.9-2.3-.2-.7.7-.5 1.8.3 2.4l2 1.6 2-1.6c.8-.6 1-1.7.3-2.4z" fill="#fff"/>' },
  { id: "phone", name: "Calls", bg: G("#62E583", "#20AD47"), svg: '<path d="M8.2 3.6l2.1 4.3c.2.4.1.9-.3 1.2l-1.5 1.2a11 11 0 0 0 5.2 5.2l1.2-1.5c.3-.4.8-.5 1.2-.3l4.3 2.1c.4.2.6.6.5 1.1l-.6 2.6c-.1.5-.5.8-1 .8C10.9 20.2 3.8 13.1 3.7 4.7c0-.5.3-.9.8-1l2.6-.6c.5-.1.9.1 1.1.5z" fill="#fff"/>' },
  { id: "sms", name: "Text", bg: G("#5DB0FF", "#1C6CEB"), svg: '<path d="M5.5 5h13A2.5 2.5 0 0 1 21 7.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.4.8-3.4h-.7A2.5 2.5 0 0 1 3 14.5v-7A2.5 2.5 0 0 1 5.5 5z" fill="#fff"/><path d="M7 9.3h10M7 12.5h6.5" stroke="#2F7BF5" stroke-width="1.5" stroke-linecap="round"/>' },
  { id: "mail", name: "Yu mail", bg: G("#FFFFFF", "#E9EEF6"), svg: '<rect x="3.5" y="6" width="17" height="12.5" rx="2.2" fill="#2F7BF5"/><path d="M4 7l8 6.4L20 7" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/><path d="M4.2 17.8l5.8-5M19.8 17.8l-5.8-5" stroke="#fff" stroke-width="1.2" opacity=".55"/><circle cx="18.6" cy="6.2" r="2.6" fill="#FFC53D" stroke="#fff" stroke-width="1"/>' },
  { id: "web", name: "Web", bg: G("#6B5BE0", "#2C2470"), svg: '<circle cx="12" cy="12" r="8" fill="#fff"/><path d="M4 12h16M12 4c2.6 2.6 2.6 13.4 0 16M12 4c-2.6 2.6-2.6 13.4 0 16M5.8 7.6h12.4M5.8 16.4h12.4" fill="none" stroke="#4A3DB8" stroke-width="1.2"/>' },
  { id: "calendar", name: "Calendar", bg: G("#FFFFFF", "#F1F1F4"), svg: '<text x="12" y="8.6" font-size="4.6" text-anchor="middle" fill="#E5483A" font-weight="800" font-family="Plus Jakarta Sans,Arial">SAT</text><text x="12" y="19.4" font-size="10.5" text-anchor="middle" fill="#111" font-weight="500" font-family="Plus Jakarta Sans,Arial">12</text>' },
  { id: "bank", name: "Dum bank", bg: G("#17A36F", "#07583D"), svg: '<path d="M12 3.6l8.4 4.6v1.6H3.6V8.2z" fill="#fff"/><path d="M5.6 11h2.2v6H5.6zM10.9 11h2.2v6h-2.2zM16.2 11h2.2v6h-2.2z" fill="#fff"/><rect x="3.6" y="18" width="16.8" height="2.2" rx=".6" fill="#fff"/><circle cx="12" cy="7.4" r="1.2" fill="#0F8058"/>' },
  { id: "stock", name: "Store", bg: G("#FFD866", "#F5A80F"), svg: '<path d="M4 9.2l1.6-4.4h12.8L20 9.2z" fill="#fff"/><path d="M4 9.2h16c0 1.4-1.1 2.3-2.7 2.3-1.3 0-2.3-.9-2.6-2.3-.3 1.4-1.4 2.3-2.7 2.3s-2.4-.9-2.7-2.3c-.3 1.4-1.3 2.3-2.6 2.3C5.1 11.5 4 10.6 4 9.2z" fill="#1A1B3A"/><rect x="5" y="11.8" width="14" height="8" rx="1" fill="#fff"/><rect x="10.2" y="14.2" width="3.6" height="5.6" fill="#F5A80F"/>' },
  { id: "team", name: "My team", bg: G("#CBBEFF", "#8A73F0"), svg: '<circle cx="8.6" cy="8.6" r="3.1" fill="#fff"/><circle cx="16.2" cy="9.6" r="2.5" fill="#fff" opacity=".85"/><path d="M2.8 19.4c.6-3.6 3-5.6 5.8-5.6s5.2 2 5.8 5.6z" fill="#fff"/><path d="M14.6 14.1c2.7-.4 5.2 1.2 5.9 4.6h-5.1c-.2-1.8-.5-3.3-.8-4.6z" fill="#fff" opacity=".85"/>' },
  { id: "customers", name: "Customers", bg: G("#FFA48F", "#FF6A4D"), svg: '<rect x="4" y="3.6" width="16" height="17" rx="2.4" fill="#fff"/><circle cx="12" cy="9.6" r="2.8" fill="#FF6A4D"/><path d="M7.2 17c.5-2.6 2.4-3.9 4.8-3.9s4.3 1.3 4.8 3.9z" fill="#FF6A4D"/><rect x="2.6" y="7" width="2.6" height="1.6" rx=".8" fill="#FFD6CC"/><rect x="2.6" y="11" width="2.6" height="1.6" rx=".8" fill="#FFD6CC"/><rect x="2.6" y="15" width="2.6" height="1.6" rx=".8" fill="#FFD6CC"/>' },
  { id: "records", name: "Files", bg: G("#3A3C6E", "#15162E"), svg: '<path d="M3.6 7.2a1.6 1.6 0 0 1 1.6-1.6h4.4l1.8 1.8h7.4a1.6 1.6 0 0 1 1.6 1.6v8.6a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6z" fill="#FFC53D"/><path d="M3.6 10.2h16.8v7.4a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6z" fill="#FFD866"/><rect x="7" y="12.4" width="7" height="1.4" rx=".7" fill="#B98000"/>' },
  { id: "askai", name: "Ask AI", bg: G("#C9BCFF", "#6C55E0"), svg: '<path d="M5 5.5h14a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-6.2L8.6 20v-3H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z" fill="#fff"/><path d="M12 7.6l.95 2.25 2.25.95-2.25.95L12 14l-.95-2.25-2.25-.95 2.25-.95z" fill="#6C55E0"/><circle cx="16.4" cy="9" r=".9" fill="#FF8A70"/>' },
  { id: "studio", name: "Studio", bg: "linear-gradient(180deg,#2B2D5E,#0E0F24)", svg: '<path d="M12 3.2l1.7 4.4 4.4 1.7-4.4 1.7L12 15.4l-1.7-4.4L5.9 9.3l4.4-1.7z" fill="#FFC53D"/><path d="M18 13.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#FF8A70"/><path d="M6.2 15l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" fill="#B9A7FF"/>' },
  { id: "ads", name: "Ads Manager", bg: G("#2F7BF5", "#1747B8"), svg: '<path d="M5 10h4l8-4.5v13L9 14H5z" fill="#fff"/><path d="M8.6 14.2l1.4 5h2.4l-1-4.4" fill="#fff" opacity=".85"/><path d="M19 9.5a3 3 0 0 1 0 5" fill="none" stroke="#FFC53D" stroke-width="1.6" stroke-linecap="round"/>' },
  { id: "mafoh", name: "Mafoh", bg: G("#FF7A5C", "#E8401F"), svg: '<rect x="3.6" y="8.2" width="16.8" height="7.6" rx="3.8" fill="#FFF6EE"/><circle cx="16.3" cy="12" r="2.6" fill="#FF5B3A"/>' },
];
export const DOCK: AppId[] = ["phone", "chats", "social", "web"];

/** Extra screen ids used in explore mode that are not home-screen apps. */
export type ScreenAppId = AppId | "dms" | "notifs";

export const appInfo = (id: string): PhoneApp => APPS.find((a) => a.id === (id === "dms" ? "social" : id)) ?? APPS[APPS.length - 1];

/** Notification app label to app id. */
const N_APPMAP: Record<string, AppId> = {
  Doochat: "chats", Chats: "chats", "Dum bank": "bank", Bank: "bank", "Social media": "social", Social: "social",
  Inbox: "mail", "Yu mail": "mail", Mail: "mail", Web: "web", Browser: "web", Calendar: "calendar", Text: "sms",
  Messages: "sms", "My team": "team", Team: "team", Store: "stock", Stock: "stock", Files: "records", Records: "records",
  Calls: "phone", Phone: "phone", Ads: "ads", "Ads Manager": "ads", Mafoh: "mafoh", Studio: "studio", "Ask AI": "askai",
};
export const appKey = (name: string): AppId => N_APPMAP[name] ?? "mafoh";

const LIST_APP: Record<string, AppId> = { Stock: "stock", Calendar: "calendar", Roster: "team", Customers: "customers", Money: "bank", Receipts: "records", "Follow-ups": "customers" };

/** Which app a scene happens in. */
export function appOf(seg: Scene): ScreenAppId {
  switch (seg.app) {
    case "chat": return seg.theme === "ig" ? "dms" : seg.theme === "sms" ? "sms" : "chats";
    case "call": return "phone";
    case "feed": return "social";
    case "browser": return "web";
    case "mail": return "mail";
    case "studio": return "studio";
    case "ads": return "ads";
    case "lock": return "notifs";
    case "dash": return "mafoh";
    case "list": return LIST_APP[seg.title] ?? "mafoh";
    default: return "mafoh";
  }
}

export const BIZ_TYPES = ["Pharmacy", "Fashion and clothing", "Food and catering", "Beauty and salon", "Shop or supermarket", "Logistics and delivery", "School or training", "Something else"];
