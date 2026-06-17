export default function ConnectionBadge({ connected, reconnecting }) {
  let label = 'Disconnected';
  let color = 'bg-red-100 text-red-700';

  if (reconnecting) {
    label = 'Reconnecting…';
    color = 'bg-amber-100 text-amber-700';
  } else if (connected) {
    label = 'Live';
    color = 'bg-emerald-100 text-emerald-700';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${color}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          connected ? 'animate-pulse bg-emerald-500' : reconnecting ? 'bg-amber-500' : 'bg-red-500'
        }`}
      />
      {label}
    </span>
  );
}
