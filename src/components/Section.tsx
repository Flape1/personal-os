export default function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-14">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xs font-medium uppercase tracking-widest text-neutral-500">{title}</h2>
        {hint && <span className="text-xs text-neutral-600">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
