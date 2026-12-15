/** The KnowBack loop: knowledge leaving one person and arriving at another, continuously. Decorative only. */
export function ContinuityThread() {
  const loop =
    'M200 100 C 240 44 330 34 352 100 C 330 166 240 156 200 100 C 160 44 70 34 48 100 C 70 166 160 156 200 100 Z';
  return (
    <svg className="kb-thread" viewBox="0 0 400 200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="kb-thread-a" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--kb-loop-soft)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--kb-loop-soft)" />
        </linearGradient>
        <linearGradient id="kb-thread-b" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="var(--kb-signal)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--kb-signal)" />
        </linearGradient>
      </defs>
      <path className="kb-thread-base" d={loop} pathLength={100} />
      <path className="kb-thread-run kb-thread-run-a" d={loop} pathLength={100} stroke="url(#kb-thread-a)" />
      <path className="kb-thread-run kb-thread-run-b" d={loop} pathLength={100} stroke="url(#kb-thread-b)" />
      <circle className="kb-thread-node" cx="48" cy="100" r="4" />
      <circle className="kb-thread-node kb-thread-node-mid" cx="200" cy="100" r="3" />
      <circle className="kb-thread-node" cx="352" cy="100" r="4" />
    </svg>
  );
}
