// The k-th smallest of a list, by selection rather than a whole sort. Only order is asked, so where no value is NaN or -0
// (which a sort places apart from +0) the value is the very one a sort would put at k. The list is reordered.
/** Can selection stand in for a numeric sort of this list? No NaN, no -0. */
export function selectable(a) {
  for (let i=0;i<a.length;i++) {const x=a[i];if (x!==x || x===0 && 1/x<0) return false;}
  return true;
}
/** The value a numeric sort would put at k (0 <= k < length). */
export function kth(a,k) {
  let lo=0,hi=a.length-1,turns=0;
  while (hi>lo) {
    if (++turns>60) {
      // A pathological list: sort what is left.
      const part=Array.prototype.slice.call(a,lo,hi+1).sort((p,q)=>p-q);
      for (let t=0;t<part.length;t++) a[lo+t]=part[t];
      return a[k];
    }
    const x=a[lo],y=a[(lo+hi)>>1],z=a[hi],pivot=x<y?(y<z?y:x<z?z:x):(x<z?x:y<z?z:y);
    let i=lo,j=hi;
    while (i<=j) {
      while (a[i]<pivot) i++;
      while (a[j]>pivot) j--;
      if (i<=j) {const t=a[i];a[i]=a[j];a[j]=t;i++;j--;}
    }
    if (k<=j) hi=j;
    else if (k>=i) lo=i;
    else return a[k];
  }
  return a[k];
}
