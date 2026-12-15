"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const v2_1 = require("firebase-functions/v2");
// Imported first in index.ts: caps instances of EVERY function (spike / abuse protection).
(0, v2_1.setGlobalOptions)({ maxInstances: 10 });
//# sourceMappingURL=global-options.js.map