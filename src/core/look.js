// Looks still on trial (?qa&look=camera,...): nothing here is on unless a tester's address asks for it.
export function looks(search) {
  const p=new URLSearchParams(search ?? '');
  return new Set(p.has('qa')?(p.get('look') ?? '').split(',').filter(Boolean):[]);
}
export const look=looks(typeof document==='undefined'?'':globalThis.location?.search);
