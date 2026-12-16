"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.localDayIn = localDayIn;
/** Local calendar day (YYYY-MM-DD) in an IANA timezone; falls back to UTC for unknown zones. */
function localDayIn(timeZone, date = new Date()) {
    try {
        return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    }
    catch {
        return date.toISOString().slice(0, 10);
    }
}
//# sourceMappingURL=local-day.js.map