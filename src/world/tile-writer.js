// IndexedDB snapshots large meshes synchronously. Keep that work off
// the renderer, generation, network and scout threads.
import {serveWrites} from './tile-store.js';

self.onmessage=({data})=>serveWrites(data.port);
