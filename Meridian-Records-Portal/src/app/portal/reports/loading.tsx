/** Skeleton in the shape of the reports page, shown while the session and reports load. */
export default function PortalReportsLoading() {
  const bar = 'rounded-md bg-sunken motion-safe:animate-pulse';
  return (
    <div className="flex min-h-dvh flex-1 flex-col" aria-busy="true">
      <div className="h-16 border-b border-line" />
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 sm:px-6 lg:pt-12">
        <div className={`h-4 w-40 ${bar}`} />
        <div className={`mt-3 h-10 w-72 max-w-full ${bar}`} />
        <div className="mt-8 grid gap-8 rounded-2xl border border-line bg-surface p-5 sm:p-8 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
          <div className={`mx-auto aspect-[3/4] w-full max-w-[15rem] ${bar}`} />
          <div className="space-y-4">
            <div className={`h-4 w-32 ${bar}`} />
            <div className={`h-7 w-4/5 ${bar}`} />
            <div className={`h-4 w-2/3 ${bar}`} />
            <div className={`h-4 w-1/2 ${bar}`} />
            <div className={`mt-6 h-11 w-44 ${bar}`} />
          </div>
        </div>
      </div>
      <span className="sr-only" role="status">
        Loading
      </span>
    </div>
  );
}
