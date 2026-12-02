import { jsPDF } from "jspdf";
import type { Property, Stay } from "./store";
import { LOGONEW_IMAGE } from "./logonew-image";

const NAVY = "#12244d";
const BLUE = "#2f7fc4";
const MUTED = "#687792";
const PANEL_BORDER = "#d9e4f2";
const PANEL_FILL = "#f8fbff";

function imageFormat(image: string) {
  return image.startsWith("data:image/png") ? "PNG" : "JPEG";
}

function fitLines(doc: jsPDF, value: string, width: number, maxLines: number) {
  const lines = doc.splitTextToSize(String(value || "—"), width) as string[];
  if (lines.length <= maxLines) return lines;
  const trimmed = lines.slice(0, maxLines);
  trimmed[maxLines - 1] = `${trimmed[maxLines - 1].replace(/[\s,.-]+$/, "")}…`;
  return trimmed;
}

export function makeReceipt(
  stay: Stay,
  property: Property,
  options: { receiptLabel?: string; statusLabel?: string } = {},
) {
  // One single A4 page: guest details (left) + attached ID copy (right).
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  doc.setProperties({
    title: `${property.name} — Guest Registration Receipt`,
    author: "StarTech Solutions",
    subject: "Guest registration receipt with attached ID copy",
  });

  // Page frame
  doc.setFillColor("#ffffff");
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setDrawColor(PANEL_BORDER);
  doc.setLineWidth(0.35);
  doc.roundedRect(7, 7, pageWidth - 14, pageHeight - 14, 2.5, 2.5);

  // ---- Top: property / establishment as the main heading (no logo at top) ----
  doc.setTextColor(BLUE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("GUEST REGISTRATION RECEIPT", pageWidth / 2, 14, { align: "center" });

  const headingSize = property.name.length > 38 ? 15 : property.name.length > 24 ? 18 : 21;
  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(headingSize);
  const headingLines = fitLines(doc, property.name, contentWidth - 8, 2);
  let headingY = 22;
  headingLines.forEach((line) => {
    doc.text(line, pageWidth / 2, headingY, { align: "center" });
    headingY += headingSize * 0.42;
  });

  doc.setTextColor(MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  if (property.location) doc.text(property.location, pageWidth / 2, headingY + 1.5, { align: "center" });

  const infoY = Math.max(40, headingY + 6);
  doc.setFontSize(7.8);
  doc.setTextColor(MUTED);
  doc.text(`Registration ID: ${stay.id.slice(0, 8).toUpperCase()}`, margin + 2, infoY);
  doc.text(`Issued: ${new Date().toLocaleString("en-IN")}`, pageWidth - margin - 2, infoY, { align: "right" });
  doc.setDrawColor(BLUE);
  doc.setLineWidth(0.55);
  doc.line(margin, infoY + 3.5, pageWidth - margin, infoY + 3.5);

  // ---- Single-page split layout ----
  const panelTop = infoY + 7;
  const panelBottom = 248;
  const panelHeight = panelBottom - panelTop;
  const gap = 4;
  const leftX = margin;
  const leftW = (contentWidth - gap) / 2;
  const rightX = leftX + leftW + gap;
  const rightW = leftW;

  const drawPanel = (x: number, w: number, title: string) => {
    doc.setFillColor(PANEL_FILL);
    doc.setDrawColor(PANEL_BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, panelTop, w, panelHeight, 1.8, 1.8, "FD");
    doc.setFillColor(NAVY);
    doc.roundedRect(x, panelTop, w, 10, 1.8, 1.8, "F");
    doc.rect(x, panelTop + 7, w, 3, "F");
    doc.setTextColor("#ffffff");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(title, x + w / 2, panelTop + 6.8, { align: "center" });
  };

  drawPanel(leftX, leftW, "Guest Details");
  drawPanel(rightX, rightW, "Attached ID Copy");

  // Left: guest details
  const rows: [string, string][] = [
    ["Guest name", stay.name],
    ["Mobile number", stay.mobile],
    ["Nationality", stay.nationality || "—"],
    ["Date of birth", stay.dob || "—"],
    ["ID type", stay.idType],
    ["ID number", stay.idNumber],
    ["Address", stay.address || "—"],
    ["Room number", stay.room],
    ["Check-in", new Date(stay.checkIn).toLocaleString("en-IN")],
    ["Check-out", new Date(stay.checkOut).toLocaleString("en-IN")],
    ["Purpose of visit", stay.purposeOfVisit || "—"],
    ["Advance payment", typeof stay.advancePayment === "number" ? `Rs. ${stay.advancePayment.toLocaleString("en-IN")}` : "—"],
    ["Status", options.statusLabel || (stay.status === "active" ? "Checked in" : "Checked out")],
  ];

  const detailRows = rows.map(([label, value]) => {
    doc.setFontSize(8.1);
    const valueLines = fitLines(doc, value, 57, label === "Address" ? 3 : 2);
    return { label, valueLines, height: Math.max(10.5, valueLines.length * 3.7 + 5.5) };
  });
  const detailsStartY = panelTop + 16;
  const baseHeight = detailRows.reduce((sum, row) => sum + row.height, 0);
  const extraGap = Math.max(0, Math.min(6, (panelBottom - 7 - detailsStartY - baseHeight) / Math.max(1, detailRows.length - 1)));
  let y = detailsStartY;
  detailRows.forEach((row, index) => {
    doc.setTextColor(MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.text(row.label.toUpperCase(), leftX + 4, y);
    doc.setTextColor(NAVY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.1);
    row.valueLines.forEach((line, lineIndex) => doc.text(line, leftX + 31, y + lineIndex * 3.7));
    y += row.height + (index < detailRows.length - 1 ? extraGap : 0);
    if (index < detailRows.length - 1) {
      doc.setDrawColor("#e7eef7");
      doc.setLineWidth(0.2);
      doc.line(leftX + 4, y - 3.4, leftX + leftW - 4, y - 3.4);
    }
  });

  // Right: attached ID copy, all inside the same page
  const attachedPhotos = [
    ["Front of ID", stay.frontPhoto],
    ["Back of ID", stay.backPhoto],
    ["Guest live photo", stay.livePhoto],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  if (!attachedPhotos.length) {
    doc.setDrawColor(PANEL_BORDER);
    doc.setFillColor("#ffffff");
    doc.roundedRect(rightX + 6, panelTop + 24, rightW - 12, 42, 1.5, 1.5, "FD");
    doc.setTextColor(MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("No ID copy attached", rightX + rightW / 2, panelTop + 43, { align: "center" });
    doc.setFontSize(6.8);
    doc.text("ID photos captured at check-in will appear here.", rightX + rightW / 2, panelTop + 49, { align: "center" });
  } else {
    const slotsTop = panelTop + 13;
    const slotsHeight = panelBottom - slotsTop - 4;
    const slotHeight = slotsHeight / attachedPhotos.length;
    attachedPhotos.forEach(([label, image], index) => {
      const slotY = slotsTop + index * slotHeight;
      doc.setTextColor(NAVY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.4);
      doc.text(label, rightX + rightW / 2, slotY + 4.5, { align: "center" });

      const maxW = rightW - 10;
      const maxH = slotHeight - 10;
      let imgW = maxW;
      let imgH = maxH;
      try {
        const props = doc.getImageProperties(image);
        if (props?.width && props?.height) {
          const ratio = props.width / props.height;
          imgH = Math.min(maxH, maxW / ratio);
          imgW = imgH * ratio;
          if (imgW > maxW) {
            imgW = maxW;
            imgH = imgW / ratio;
          }
        }
      } catch { /* keep fitted box */ }
      const imgX = rightX + (rightW - imgW) / 2;
      const imgY = slotY + 6.5 + Math.max(0, (maxH - imgH) / 2);
      doc.addImage(image, imageFormat(image), imgX, imgY, imgW, imgH);
      doc.setDrawColor(PANEL_BORDER);
      doc.setLineWidth(0.25);
      doc.rect(imgX, imgY, imgW, imgH);
    });
  }

  // ---- Bottom: thank-you note + small StarTech Solutions footer logo ----
  doc.setTextColor(MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.text("Thank you for staying with us. Please keep this receipt for your records.", pageWidth / 2, 254, { align: "center" });
  doc.setDrawColor(PANEL_BORDER);
  doc.setLineWidth(0.25);
  doc.line(margin, 258, pageWidth - margin, 258);

  // logonew.jpg is a wide logo; keep it small and neat at the very bottom.
  const logoW = 46;
  let logoH = 25.9;
  try {
    const logoProps = doc.getImageProperties(LOGONEW_IMAGE);
    if (logoProps?.width && logoProps?.height) logoH = (logoW * logoProps.height) / logoProps.width;
  } catch { /* keep default aspect */ }
  logoH = Math.min(logoH, 26);
  const logoY = Math.min(262, pageHeight - 9 - logoH);
  doc.addImage(LOGONEW_IMAGE, "JPEG", (pageWidth - logoW) / 2, logoY, logoW, logoH);

  return doc;
}
