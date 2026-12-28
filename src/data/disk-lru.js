// Disposable IndexedDB storage. The payload, its recency and the running
// totals change in one transaction, including when several workers write.
// Scanning the eviction index never clones a tile or range.
export class DiskLRU {
  // spare: the bytes held above which opportunistic writes stop.
  constructor(name,{bytes,count,writing=bytes,spare=bytes}) {
    Object.assign(this,{name,bytes,count,writing,spare,pending:0});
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

  // Any number of readers at once, in every worker: a read asks for nothing but the entry itself. That it was used is
  // written down beside it, in the index alone, which no reader waits for. (In one transaction with the read it had the
  // fifty tiles of a second visit come off the disk one after another.)
  async get(key) {
    const db=await this.open();
    if (!db) return;
    return new Promise(resolve=>{
      const tx=db.transaction('data'),data=tx.objectStore('data').get(key);
      tx.oncomplete=()=>{
        if (data.result!==undefined) this.touch(db,key);
        resolve(data.result);
      };
      tx.onabort=()=>resolve();
    }).catch(()=>undefined);
  }
  touch(db,key) {
    try {
      const usage=db.transaction('usage','readwrite').objectStore('usage'),entry=usage.get(key);
      entry.onsuccess=()=>{
        if (!entry.result) return; // let go of since
        const totals=usage.get('');
        totals.onsuccess=()=>{
          const state=totals.result;
          usage.put({...entry.result,at:++state.clock},key);
          usage.put(state,'');
        };
      };
    } catch {/* closed: a read without a trace */}
  }

  // Synchronous snapshot: the caller can transfer its buffers immediately
  // after this call. A busy or unavailable store simply skips the write.
  // Only accepted writes call settled, once, on commit or abort. A spare
  // write may use free space but must not evict even a single older entry.
  // keep (a Set of keys): these go only when nothing else is left to let go.
  put(db,key,value,size,{settled,spare=false,keep=null}={}) {
    if (!db || !key || !(size>0 && size<=this.bytes) || this.pending+size>this.writing) return false;
    let tx;
    try {
      tx=db.transaction(['data','usage'],'readwrite');
      const data=tx.objectStore('data'),usage=tx.objectStore('usage');
      data.put(value,key);
      const old=usage.get(key),totals=usage.get('');
      this.pending+=size;
      tx.onabort=tx.oncomplete=event=>{
        this.pending-=size;
        if (event.type==='abort' && tx.error?.name==='QuotaExceededError') this.refused(db,keep);
        settled?.(event.type==='complete');
      };
      totals.onsuccess=()=>{
        // The totals record has no 'at', so it is absent from the index.
        const state=totals.result ?? {bytes:0,count:0,clock:0};
        state.bytes+=size-(old.result?.size ?? 0);
        if (!old.result) state.count++;
        const over=()=>state.bytes>this.bytes || state.count>this.count;
        if (spare && (over() || state.bytes>this.spare)) {tx.abort();return;}
        usage.put({size,at:++state.clock},key);
        this.evict(tx,state,keep && (k=>k===key || keep.has(k)));
      };
      return true;
    } catch {tx?.abort();return false;}
  }

  // Lets the oldest go until the rest fit, and writes the totals. spared(key): these only when nothing else is left.
  evict(tx,state,spared=null) {
    const data=tx.objectStore('data'),usage=tx.objectStore('usage'),over=()=>state.bytes>this.bytes || state.count>this.count;
    const pass=spared=>{
      if (!over()) {usage.put(state,'');return;}
      const oldest=usage.index('oldest').openCursor();
      oldest.onsuccess=()=>{
        const cursor=oldest.result;
        if (!cursor) {if (spared) pass(null);else tx.abort();return;}
        if (!spared?.(cursor.primaryKey)) {
          state.bytes-=cursor.value.size;
          state.count--;
          data.delete(cursor.primaryKey);
          cursor.delete();
        }
        if (over()) cursor.continue();else usage.put(state,'');
      };
    };
    pass(spared);
  }

  // The browser has less room to give than we allowed ourselves (a full disk,
  // a private window): live within three quarters of what it did hold.
  refused(db,keep) {
    try {
      const tx=db.transaction(['data','usage'],'readwrite'),totals=tx.objectStore('usage').get('');
      totals.onsuccess=()=>{
        const state=totals.result ?? {bytes:0,count:0,clock:0};
        this.bytes=Math.min(this.bytes,Math.floor(state.bytes*.75));
        this.evict(tx,state,keep && (k=>keep.has(k)));
      };
    } catch {this.bytes=0;}
  }

  // Lets go of every entry whose key fails the test: what no reader will ask for again.
  sweep(db,wanted) {
    return new Promise(resolve=>{
      const tx=db.transaction(['data','usage'],'readwrite'),usage=tx.objectStore('usage'),totals=usage.get('');
      tx.oncomplete=tx.onabort=()=>resolve();
      totals.onsuccess=()=>{
        const state=totals.result;
        if (!state) return;
        const all=usage.index('oldest').openCursor();
        all.onsuccess=()=>{
          const cursor=all.result;
          if (!cursor) {usage.put(state,'');return;}
          if (!wanted(cursor.primaryKey)) {
            state.bytes-=cursor.value.size;
            state.count--;
            tx.objectStore('data').delete(cursor.primaryKey);
            cursor.delete();
          }
          cursor.continue();
        };
      };
    }).catch(()=>{});
  }
}
