export const panelClass = "rounded-md border border-slate-200 bg-white shadow-sm";
export const sectionHeadingClass = "text-base font-semibold";
export const fieldClass = "grid gap-1.5 text-sm font-medium text-slate-700";
export const inputClass = [
  "h-9 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 outline-none",
  "focus:border-teal-700 focus:ring-2 focus:ring-teal-700/25 disabled:bg-slate-100 disabled:text-slate-500",
].join(" ");

const buttonBase = [
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-semibold outline-none",
  "enabled:cursor-pointer focus-visible:ring-2 focus-visible:ring-teal-700/50 disabled:cursor-default disabled:opacity-50",
].join(" ");
const buttonSurface = "border-slate-300 bg-white text-slate-800 hover:bg-slate-100";
export const buttonClass = `${buttonBase} ${buttonSurface} h-9 px-3 text-sm`;
export const primaryButtonClass = `${buttonBase} h-9 border-teal-700 bg-teal-700 px-3 text-sm text-white hover:bg-teal-800`;
export const smallButtonClass = `${buttonBase} ${buttonSurface} h-7 px-1.5 text-xs sm:px-2.5`;
