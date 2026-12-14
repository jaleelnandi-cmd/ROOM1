const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

if (!s.includes('tab === "reports"')) {
  // 1. Add state for report filters
  const stateAnchor = "const [showPropertyForm, setShowPropertyForm] = useState(false);";
  const stateInsert = `const [reportMode, setReportMode] = useState<"month" | "day" | "range">("month");
  const [reportMonth, setReportMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [reportDay, setReportDay] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reportFrom, setReportFrom] = useState<string>(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); });
  const [reportTo, setReportTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reportPropertyId, setReportPropertyId] = useState<string>("all");
  `;
  if (s.includes(stateAnchor)) {
    s = s.replace(stateAnchor, stateInsert + stateAnchor);
  }

  // 2. Allow "reports" in sidebar for super-admin and client only (not staff)
  s = s.replace(
    'if (isSuperAdmin) return ["overview", "bookings", "contact", "about"].includes(item.id);',
    'if (isSuperAdmin) return ["overview", "bookings", "reports", "contact", "about"].includes(item.id);'
  );
  s = s.replace(
    '{ label: "Manage & support", ids: ["team", "settings", "contact", "about"] },',
    '{ label: "Manage & support", ids: ["reports", "team", "settings", "contact", "about"] },'
  );
  s = s.replace(
    'if (item.id === "settings") return isClient;',
    'if (item.id === "settings") return isClient;\n            if (item.id === "reports") return Boolean(isSuperAdmin || isClient);'
  );

  // 3. Add Reports view before {tab === "contact" && <>
  const contactAnchor = '{tab === "contact" && <>';
  const reportsBlock = `{tab === "reports" && (isSuperAdmin || isClient) && (() => {
        const sourceStays = (isSuperAdmin ? allStays : stays).filter((st: any) => {
          if (reportPropertyId !== "all" && st.propertyId !== reportPropertyId) return false;
          const rawDate = st.checkIn || st.createdAt || st.checkOut;
          if (!rawDate) return false;
          const dt = new Date(rawDate);
          if (Number.isNaN(dt.getTime())) return false;
          const isoDay = dt.toISOString().slice(0, 10);
          if (reportMode === "month") return isoDay.slice(0, 7) === reportMonth;
          if (reportMode === "day") return isoDay === reportDay;
          return isoDay >= reportFrom && isoDay <= reportTo;
        });

        const propLookup = new Map<string, string>();
        (data?.properties || []).forEach((pr: any) => propLookup.set(pr.id, pr.name));

        const numField = (row: any, keys: string[]) => {
          for (const k of keys) {
            const v = Number(row?.[k]);
            if (!Number.isNaN(v) && Number.isFinite(v)) return v;
          }
          return 0;
        };
        const strField = (row: any, keys: string[], fallback = "-") => {
          for (const k of keys) {
            const v = row?.[k];
            if (typeof v === "string" && v.trim()) return v.trim();
          }
          return fallback;
        };

        const totalRoomsGone = sourceStays.length;
        const totalAmount = sourceStays.reduce((sum: number, r: any) => sum + numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"]), 0);
        const totalCash = sourceStays.reduce((sum: number, r: any) => {
          const mode = strField(r, ["paymentMode", "paymentMethod", "paymentType", "mode", "payMode"], "").toLowerCase();
          return mode.includes("cash") ? sum + numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"]) : sum;
        }, 0);

        const exportCsv = () => {
          const headers = ["Property", "Guest Name", "Mobile", "Room", "Check-in", "Check-out", "Source / Type", "Payment Mode", "Amount", "Status"];
          const rows = sourceStays.map((r: any) => [
            propLookup.get(r.propertyId) || property?.name || "-",
            strField(r, ["name", "guestName", "fullName"]),
            strField(r, ["mobile", "phone", "contact"]),
            strField(r, ["room", "roomNumber"]),
            r.checkIn ? new Date(r.checkIn).toLocaleString("en-IN") : "-",
            r.checkOut ? new Date(r.checkOut).toLocaleString("en-IN") : "Active",
            strField(r, ["bookingSource", "source", "type", "bookingType"], "Check-in"),
            strField(r, ["paymentMode", "paymentMethod", "paymentType", "mode"], "-"),
            numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"]),
            strField(r, ["status"], "recorded"),
          ]);
          const csvContent = [headers, ...rows]
            .map((line) => line.map((cell) => \`"\${String(cell ?? "").replace(/"/g, '""')}"\`).join(","))
            .join("\\r\\n");
          const blob = new Blob(["\\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          const periodTag = reportMode === "month" ? reportMonth : reportMode === "day" ? reportDay : \`\${reportFrom}_to_\${reportTo}\`;
          a.href = url;
          a.download = \`statement-\${periodTag}.csv\`;
          a.click();
          URL.revokeObjectURL(url);
        };

        return <>
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {isSuperAdmin ? "ADMIN STATEMENT" : "CLIENT STATEMENT"}</div>
              <h1>Performance &amp; Statement Sheet</h1>
              <p>Select a month, single date, or date range to view room check-ins and export an Excel (.csv) statement.</p>
            </div>
            <button type="button" className="btn-primary" onClick={exportCsv}>Download Excel (.CSV)</button>
          </div>

          <div className="panel" style={{ padding: "16px", marginBottom: "16px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "end" }}>
            <div style={{ display: "flex", gap: "6px" }}>
              <button type="button" className={reportMode === "month" ? "btn-primary" : "btn-secondary"} onClick={() => setReportMode("month")}>Month</button>
              <button type="button" className={reportMode === "day" ? "btn-primary" : "btn-secondary"} onClick={() => setReportMode("day")}>Single Day</button>
              <button type="button" className={reportMode === "range" ? "btn-primary" : "btn-secondary"} onClick={() => setReportMode("range")}>From – To</button>
            </div>

            {reportMode === "month" && (
              <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                Select Month
                <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
              </label>
            )}

            {reportMode === "day" && (
              <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                Select Date
                <input type="date" value={reportDay} onChange={(e) => setReportDay(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
              </label>
            )}

            {reportMode === "range" && (
              <>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                  From Date
                  <input type="date" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                  To Date
                  <input type="date" value={reportTo} onChange={(e) => setReportTo(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                </label>
              </>
            )}

            {isSuperAdmin && (
              <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                Client / Property
                <select value={reportPropertyId} onChange={(e) => setReportPropertyId(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                  <option value="all">All Clients</option>
                  {(data?.properties || []).map((pr: any) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="stats-grid booking-stats" style={{ marginBottom: "16px" }}>
            <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-green"><BedDouble size={20} /></span><span className="stat-detail">Rooms</span></div><div className="stat-value">{totalRoomsGone}</div><div className="stat-label">Rooms went / checked-in</div><div className="stat-sub">Filtered period records</div></div>
            <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-lilac"><Activity size={20} /></span><span className="stat-detail">Total</span></div><div className="stat-value">{totalAmount}</div><div className="stat-label">Total amount</div><div className="stat-sub">From recorded stay fields</div></div>
            <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-cream"><CheckCircle2 size={20} /></span><span className="stat-detail">Cash</span></div><div className="stat-value">{totalCash}</div><div className="stat-label">Cash amount</div><div className="stat-sub">Cash payment entries</div></div>
          </div>

          <div className="panel" style={{ padding: "14px", overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "8px" }}>Guest</th>
                  <th style={{ padding: "8px" }}>Mobile</th>
                  <th style={{ padding: "8px" }}>Room</th>
                  <th style={{ padding: "8px" }}>Check-in</th>
                  <th style={{ padding: "8px" }}>Check-out</th>
                  <th style={{ padding: "8px" }}>Type / Mode</th>
                  <th style={{ padding: "8px" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {sourceStays.map((r: any, i: number) => (
                  <tr key={r.id || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "8px", fontWeight: 600 }}>{strField(r, ["name", "guestName", "fullName"])}</td>
                    <td style={{ padding: "8px" }}>{strField(r, ["mobile", "phone", "contact"])}</td>
                    <td style={{ padding: "8px" }}>{strField(r, ["room", "roomNumber"])}</td>
                    <td style={{ padding: "8px" }}>{r.checkIn ? new Date(r.checkIn).toLocaleString("en-IN") : "-"}</td>
                    <td style={{ padding: "8px" }}>{r.checkOut ? new Date(r.checkOut).toLocaleString("en-IN") : "Active"}</td>
                    <td style={{ padding: "8px" }}>{strField(r, ["bookingSource", "source", "type"], "Check-in")} · {strField(r, ["paymentMode", "paymentMethod", "mode"], "-")}</td>
                    <td style={{ padding: "8px" }}>{numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"])}</td>
                  </tr>
                ))}
                {sourceStays.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: "18px", textAlign: "center", color: "#64748b" }}>No records found for the selected period.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>;
      })()}
      `;
  if (s.includes(contactAnchor)) {
    s = s.replace(contactAnchor, reportsBlock + contactAnchor);
  }
}

fs.writeFileSync(p, s, "utf8");
console.log("Added Admin & Client Reports statement with Month, Day, Date Range, and Excel (.CSV) export!");
