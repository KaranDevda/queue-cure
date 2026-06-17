export default function StatCard({ label, value, subtext, accent = 'blue' }) {
  const accents = {
    blue: 'from-healthcare-500 to-healthcare-700',
    green: 'from-emerald-500 to-emerald-700',
    amber: 'from-amber-500 to-amber-600',
    slate: 'from-slate-500 to-slate-700',
  };

  return (
    <div className="card relative overflow-hidden">
      <div
        className={`absolute -right-4 -top-4 h-20 w-20 rounded-full bg-gradient-to-br ${accents[accent]} opacity-10`}
      />
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      {subtext && <p className="mt-1 text-xs text-slate-400">{subtext}</p>}
    </div>
  );
}
