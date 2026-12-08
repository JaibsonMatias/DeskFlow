import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "icon";
};

const variants = {
  default: "bg-[#123B4A] text-white hover:bg-[#1b5365] disabled:opacity-50",
  outline: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  ghost: "text-slate-600 hover:bg-slate-100",
};

export function Button({
  className = "",
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  const dimensions = size === "icon" ? "h-9 w-9 justify-center p-0" : "min-h-9 px-4 py-2";
  return (
    <button
      type={type}
      className={`inline-flex items-center gap-2 rounded-md text-sm font-medium transition-colors ${dimensions} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
