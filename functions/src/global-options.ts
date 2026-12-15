import { setGlobalOptions } from 'firebase-functions/v2';

// Imported first in index.ts: caps instances of EVERY function (spike / abuse protection).
setGlobalOptions({ maxInstances: 10 });
