export function crossingFinish(tags) {
  const mark=tags['crossing:markings'];
  if (mark==='no' || tags.crossing==='unmarked') return null;
  if (/^(lines|parallel)$/.test(mark)) return 'lines';
  if (/^(zebra|ladder|piano|dots|dashes)/.test(mark) || tags.crossing==='zebra') return 'bars';
  return mark==='yes' || tags.crossing==='marked' ? 'lines' : null;
}

export function explicitCurbSides(tags) {
  const curb=tags.kerb;
  if (curb==='no' || ['flush','lowered','rolled'].includes(curb)) return [];
  return [-1,1].filter(side=>{
    const key=side===-1?'left':'right';
    return ['raised','regular'].includes(tags[`kerb:${key}`]) ||
      (['raised','regular'].includes(curb) &&
        (!tags['kerb:side'] || ['both',key].includes(tags['kerb:side'])));
  });
}

