// From three-roads packages/mesher/src/marking-ribbons.ts at d0d21b82b68564bf6c1e4675eeb45e7a8ade274d (MIT).
export function stripeLayout(kind,width) {
  const separation = width
  if (kind === 'solid-solid') return [
    { id: 'left-solid', offset: separation, broken: false },
    { id: 'right-solid', offset: -separation, broken: false },
  ]
  if (kind === 'solid-broken') return [
    { id: 'left-solid', offset: separation, broken: false },
    { id: 'right-broken', offset: -separation, broken: true },
  ]
  if (kind === 'broken-solid') return [
    { id: 'left-broken', offset: separation, broken: true },
    { id: 'right-solid', offset: -separation, broken: false },
  ]
  return [{ id: kind, offset: 0, broken: kind === 'broken' || kind === 'guide' }]
}

export function dashIntervals(start,end,dashLength,dashGap) {
  const result=[]
  for (let s = start; s < end - 1e-7; s += dashLength + dashGap) result.push([s, Math.min(end, s + dashLength)])
  return result
}
