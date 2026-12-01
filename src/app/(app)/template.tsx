/** Each navigation gets a short entrance (CSS only; skipped with reduced motion). */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="rise">{children}</div>;
}
