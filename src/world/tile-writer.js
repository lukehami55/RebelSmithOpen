// IndexedDB snapshots large meshes synchronously. Keep that work off
// the renderer, generation, network and scout threads.
import {serveWrites} from './tile-store.js';
import {VERSION} from './tile-version.js';

self.onmessage=({data})=>serveWrites(data.port,VERSION);
