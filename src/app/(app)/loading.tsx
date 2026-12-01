import { Skeleton } from "@/components/ui/skeleton";

/** Shown while a screen loads its data. Mirrors the common page shape. */
export default function AppLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-10 sm:px-6 md:pt-10" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-4 w-28 rounded-full" />
      <Skeleton className="mt-3 h-10 w-64 rounded-xl" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full rounded-full" />
      <Skeleton className="mt-8 h-40 w-full rounded-3xl" />
      <div className="mt-4 grid gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
