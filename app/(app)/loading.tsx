export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="mb-2 h-7 w-48 rounded-lg bg-line" />
      <div className="mb-8 h-4 w-72 rounded-lg bg-line/70" />
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card h-20" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-36" />
        ))}
      </div>
    </div>
  );
}
