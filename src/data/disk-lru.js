// Disposable IndexedDB storage. The payload, its recency and the running
// totals change in one transaction, including when several workers write.
// Scanning the eviction index never clones a tile or range.
export class DiskLRU {
  constructor(name,{bytes,count,writing=bytes}) {
    Object.assign(this,{name,bytes,count,writing,pending:0});
  }

  open() {
    return this.opening??=new Promise(resolve=>{
      try {
        const request=indexedDB.open(this.name,1);
        request.onupgradeneeded=()=>{
          const db=request.result;
          db.createObjectStore('data');
          db.createObjectStore('usage').createIndex('oldest','at');
        };
        request.onerror=request.onblocked=()=>resolve(null);
        request.onsuccess=()=>{
          const db=request.result;
          db.onversionchange=()=>db.close();
          resolve(db);
        };
      } catch {resolve(null);}
    });
  }

  async get(key) {
    const db=await this.open();
    if (!db) return;
    return new Promise(resolve=>{
      const tx=db.transaction(['data','usage'],'readwrite');
      const usage=tx.objectStore('usage'),entry=usage.get(key);
      let value;
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>resolve();
      entry.onsuccess=()=>{
        if (!entry.result) return;
        const totals=usage.get(''),data=tx.objectStore('data').get(key);
        totals.onsuccess=()=>{
          const state=totals.result;
          usage.put({...entry.result,at:++state.clock},key);
          usage.put(state,'');
        };
        data.onsuccess=()=>{value=data.result;};
      };
    }).catch(()=>undefined);
  }

  // Synchronous snapshot: the caller can transfer its buffers immediately
  // after this call. A busy or unavailable store simply skips the write.
  // Only accepted writes call settled, once, on commit or abort. A spare
  // write may use free space but must not evict even a single older entry.
  put(db,key,value,size,{settled,spare=false}={}) {
    if (!db || !key || !(size>0 && size<=this.bytes) || this.pending+size>this.writing) return false;
    let tx;
    try {
      tx=db.transaction(['data','usage'],'readwrite');
      const data=tx.objectStore('data'),usage=tx.objectStore('usage');
      data.put(value,key);
      const old=usage.get(key),totals=usage.get('');
      this.pending+=size;
      tx.onabort=tx.oncomplete=event=>{this.pending-=size;settled?.(event.type==='complete');};
      totals.onsuccess=()=>{
        // The totals record has no 'at', so it is absent from the index.
        const state=totals.result ?? {bytes:0,count:0,clock:0};
        state.bytes+=size-(old.result?.size ?? 0);
        if (!old.result) state.count++;
        const over=()=>state.bytes>this.bytes || state.count>this.count;
        if (spare && over()) {tx.abort();return;}
        usage.put({size,at:++state.clock},key);
        if (!over()) {usage.put(state,'');return;}
        const oldest=usage.index('oldest').openCursor();
        oldest.onsuccess=()=>{
          const cursor=oldest.result;
          if (!cursor) {tx.abort();return;}
          state.bytes-=cursor.value.size;
          state.count--;
          data.delete(cursor.primaryKey);
          cursor.delete();
          if (over()) cursor.continue();else usage.put(state,'');
        };
      };
      return true;
    } catch {tx?.abort();return false;}
  }
}
