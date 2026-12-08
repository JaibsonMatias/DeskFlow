import type { InputHTMLAttributes } from "react";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-[#7BA7A9] focus:ring-2 focus:ring-[#7BA7A9]/20 ${className}`}
      {...props}
    />
  );
}
