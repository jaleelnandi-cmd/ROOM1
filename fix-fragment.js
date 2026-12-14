const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");
s = s.replace(
  /\{\(bookingForm\.frontPhoto \|\| bookingForm\.backPhoto \|\| bookingForm\.livePhoto\) && <p className="scan-hint">ID\/live photos attached to this booking will automatically carry into the guest check-in page\.<\/p><button className="scan-button" type="button" onClick=\{scanId\} disabled=\{ocrBusy \|\| \(!form\.frontPhoto && !form\.backPhoto\)\}>/,
  '{(bookingForm.frontPhoto || bookingForm.backPhoto || bookingForm.livePhoto) && <><p className="scan-hint">ID/live photos attached to this booking will automatically carry into the guest check-in page.</p><button className="scan-button" type="button" onClick={scanId} disabled={ocrBusy || (!form.frontPhoto && !form.backPhoto && !bookingForm.frontPhoto && !bookingForm.backPhoto)}>'
);
s = s.replace(
  /(<button className="scan-button" type="button" onClick=\{scanId\} disabled=\{ocrBusy \|\| \(!form\.frontPhoto && !form\.backPhoto && !bookingForm\.frontPhoto && !bookingForm\.backPhoto\)\}>[\s\S]*?<\/button>)/,
  '</>'
);
fs.writeFileSync(p, s, "utf8");
console.log("Wrapped booking scan hint + button in fragment!");
