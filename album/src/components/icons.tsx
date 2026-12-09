import type { SVGProps } from "react";

const base = (p: SVGProps<SVGSVGElement>) => ({
  width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p,
});
export const IconBack = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M15 18l-6-6 6-6" /></svg>;
export const IconNext = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M9 18l6-6-6-6" /></svg>;
export const IconShare = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" /></svg>;
export const IconDownload = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>;
export const IconMusic = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></svg>;
export const IconMusicOff = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /><path d="M3 3l18 18" /></svg>;
export const IconClose = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M18 6L6 18M6 6l12 12" /></svg>;
export const IconCopy = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 012-2h9" /></svg>;
export const IconWhatsapp = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 21l1.6-4.7A8.5 8.5 0 1112 20.5a8.5 8.5 0 01-4-1L3 21z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.2-1.8-1-.8.6a3.5 3.5 0 01-1.6-1.6l.6-.8-1-1.8L9 9.5z" /></svg>;
export const IconImage = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" /></svg>;
export const IconZip = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M10 8h2M10 11h2M10 14h2" /></svg>;
export const IconPdf = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 15h1.5a1.5 1.5 0 000-3H9v5" /></svg>;
export const IconCheck = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M5 12l5 5 9-10" /></svg>;
export const IconBook = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 6c-2-1.4-4.6-2-8-2v14c3.4 0 6 .6 8 2 2-1.4 4.6-2 8-2V4c-3.4 0-6 .6-8 2z" /><path d="M12 6v14" /></svg>;
export const IconGrid = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" /></svg>;
export const IconExpand = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>;
