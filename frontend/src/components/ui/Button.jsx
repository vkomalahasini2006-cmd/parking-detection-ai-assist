export default function Button({ variant = "primary", className = "", type = "button", ...props }) {
  const variants = {
    primary: "bg-violet text-[#0A0D18] hover:bg-violet-mist active:scale-[0.99]",
    secondary: "border border-line-strong bg-elevated text-ink hover:border-violet/60 hover:bg-inset",
    ghost: "text-body hover:bg-elevated hover:text-ink",
    outline: "border border-line bg-transparent text-ink hover:border-line-strong hover:bg-surface",
  };

  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/50 focus-visible:ring-offset-2 focus-visible:ring-offset-midnight disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
