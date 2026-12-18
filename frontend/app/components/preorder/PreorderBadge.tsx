export function PreorderBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center bg-terracotta px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream">
      {label}
    </span>
  );
}
