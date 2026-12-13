import { jsPDF } from "jspdf";
import type { Property, Stay } from "./store";
import { LOGONEW_IMAGE } from "./logonew-image";

const NAVY = "#12244d";
const BLUE = "#2f7fc4";
const MUTED = "#687792";
const PANEL_BORDER = "#d9e4f2";
const PANEL_FILL = "#f8fbff";
const SOFT_LINE = "#e5edf7";

const ID_CARD_W = 85.6;
const ID_CARD_H = 54.0;

export interface ReceiptOptions {
  receiptLabel?: string;
  statusLabel?: string;
  createdByName?: string;
  createdByMeta?: string;
}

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

function drawFittedImageInBox(
  doc: jsPDF,
  image: string,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  pad = 1.5,
) {
  const availW = Math.max(4, boxW - pad * 2);
  const availH = Math.max(4, boxH - pad * 2);
  let drawW = availW;
  let drawH = availH;

  try {
    const props = doc.getImageProperties(image);
    if (props?.width && props?.height) {
      const imgRatio = props.width / props.height;
      const boxRatio = availW / availH;
      if (imgRatio > boxRatio) {
        drawW = availW;
        drawH = drawW / imgRatio;
      } else {
        drawH = availH;
        drawW = drawH * imgRatio;
      }
    }
  } catch {
    // Fallback to fitted box dimensions
  }

  const drawX = boxX + (boxW - drawW) / 2;
  const drawY = boxY + (boxH - drawH) / 2;
  doc.addImage(image, imageFormat(image), drawX, drawY, drawW, drawH);
}

export function makeReceipt(
  stay: Stay,
  property: Property,
  options: ReceiptOptions = {},
) {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  doc.setProperties({
    title: `${property.name} — Guest Registration Receipt`,
    author: "StarTech Solutions",
    subject: "Guest registration receipt with ID cards",
  });

  doc.setFillColor("#ffffff");
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setDrawColor(PANEL_BORDER);
  doc.setLineWidth(0.35);
  doc.roundedRect(6.5, 6.5, pageWidth - 13, pageHeight - 13, 2, 2);

  doc.setTextColor(BLUE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text(options.receiptLabel || "GUEST REGISTRATION RECEIPT", pageWidth / 2, 13.5, {
    align: "center",
  });

  const nameSize =
    property.name.length > 42 ? 15 : property.name.length > 26 ? 18 : 21;
  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(nameSize);
  const propNameLines = fitLines(doc, property.name, contentWidth - 8, 2);
  let y = 21.5;
  propNameLines.forEach((line) => {
    doc.text(line, pageWidth / 2, y, { align: "center" });
    y += nameSize * 0.42;
  });

  if (property.location) {
    doc.setTextColor(MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const addrLines = fitLines(doc, property.location, contentWidth - 12, 2);
    addrLines.forEach((line) => {
      doc.text(line, pageWidth / 2, y + 1, { align: "center" });
      y += 4.0;
    });
  }

  y += 1.5;
  doc.setFontSize(7.2);
  doc.setTextColor(MUTED);
  doc.text(`Reg ID: ${stay.id.slice(0, 8).toUpperCase()}`, margin + 1, y);
  doc.text(`Issued: ${new Date().toLocaleString("en-IN")}`, pageWidth - margin - 1, y, {
    align: "right",
  });

  y += 2.5;
  doc.setDrawColor(BLUE);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);

  const detailsTop = y + 3.5;
  const detailsHeight = 96;
  doc.setFillColor(PANEL_FILL);
  doc.setDrawColor(PANEL_BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, detailsTop, contentWidth, detailsHeight, 1.5, 1.5, "FD");

  doc.setFillColor(NAVY);
  doc.roundedRect(margin, detailsTop, contentWidth, 7.5, 1.5, 1.5, "F");
  doc.rect(margin, detailsTop + 5, contentWidth, 2.5, "F");
  doc.setTextColor("#ffffff");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text("GUEST & STAY DETAILS", margin + 4, detailsTop + 5.1);
  doc.text(
    `ROOM: ${stay.room}  ·  ${(options.statusLabel || (stay.status === "active" ? "CHECKED IN" : "CHECKED OUT")).toUpperCase()}`,
    pageWidth - margin - 4,
    detailsTop + 5.1,
    { align: "right" },
  );

  const detailItems: [string, string][] = [
    ["Guest Name", stay.name],
    ["Mobile Number", stay.mobile],
    ["ID Type", stay.idType],
    ["ID Number", stay.idNumber],
    ["Check-in", new Date(stay.checkIn).toLocaleString("en-IN")],
    ["Check-out", new Date(stay.checkOut).toLocaleString("en-IN")],
    ["Nationality", stay.nationality || "—"],
    ["Date of Birth", stay.dob || "—"],
    ["Purpose of Visit", stay.purposeOfVisit || "—"],
    [
      "Advance Payment",
      typeof stay.advancePayment === "number"
        ? `Rs. ${stay.advancePayment.toLocaleString("en-IN")}`
        : "—",
    ],
    ["Room Number", stay.room],
    ["Address", stay.address || "—"],
  ];

  const colGap = 4;
  const colW = (contentWidth - 8 - colGap) / 2;
  const col1X = margin + 4;
  const col2X = col1X + colW + colGap;
  const gridTop = detailsTop + 10.5;
  const rowsPerCol = Math.ceil(detailItems.length / 2);
  const rowH = (detailsHeight - 13) / rowsPerCol;

  detailItems.forEach(([label, value], idx) => {
    const isRightCol = idx >= rowsPerCol;
    const rowIdx = isRightCol ? idx - rowsPerCol : idx;
    const x = isRightCol ? col2X : col1X;
    const rowY = gridTop + rowIdx * rowH;

    if (rowIdx > 0) {
      doc.setDrawColor(SOFT_LINE);
      doc.setLineWidth(0.2);
      doc.line(x, rowY - 1.2, x + colW, rowY - 1.2);
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(MUTED);
    doc.text(label.toUpperCase(), x, rowY + 3.2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(NAVY);
    const valLines = fitLines(doc, value, colW - 28, 1);
    doc.text(valLines[0] || "—", x + 27, rowY + 3.2);
  });

  const idSectionTop = detailsTop + detailsHeight + 4;
  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text("ID CARD COPIES (ORIGINAL CARD SIZE · 85.6 × 54 mm)", margin + 1, idSectionTop + 3.5);

  const cardY = idSectionTop + 6;
  const totalCardSpan = ID_CARD_W * 2 + 12;
  const startCardsX = (pageWidth - totalCardSpan) / 2;
  const leftCardX = startCardsX;
  const rightCardX = startCardsX + ID_CARD_W + 12;

  const cards: { title: string; image?: string }[] = [
    { title: "FRONT OF ID", image: stay.frontPhoto },
    { title: "BACK OF ID", image: stay.backPhoto || stay.livePhoto },
  ];

  cards.forEach((card, i) => {
    const cx = i === 0 ? leftCardX : rightCardX;
    doc.setFillColor(PANEL_FILL);
    doc.setDrawColor(BLUE);
    doc.setLineWidth(0.35);
    doc.roundedRect(cx, cardY, ID_CARD_W, ID_CARD_H, 2.5, 2.5, "FD");

    if (card.image) {
      drawFittedImageInBox(doc, card.image, cx, cardY, ID_CARD_W, ID_CARD_H, 1.5);
    } else {
      doc.setTextColor(MUTED);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text(card.title, cx + ID_CARD_W / 2, cardY + ID_CARD_H / 2 - 1.5, {
        align: "center",
      });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.text("No image attached", cx + ID_CARD_W / 2, cardY + ID_CARD_H / 2 + 3.5, {
        align: "center",
      });
    }

    doc.setTextColor(MUTED);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.text(card.title, cx + ID_CARD_W / 2, cardY + ID_CARD_H + 3.6, {
      align: "center",
    });
  });

  const footerLineY = cardY + ID_CARD_H + 6.5;
  doc.setDrawColor(PANEL_BORDER);
  doc.setLineWidth(0.3);
  doc.line(margin, footerLineY, pageWidth - margin, footerLineY);

  const createdByText = options.createdByName
    ? `Created by: ${options.createdByName}${options.createdByMeta ? ` (${options.createdByMeta})` : ""}`
    : `Created by: Reception / Desk · Property: ${property.name}`;

  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.text(createdByText, pageWidth / 2, footerLineY + 4.5, { align: "center" });

  const logoW = 42;
  let logoH = 18;
  try {
    const logoProps = doc.getImageProperties(LOGONEW_IMAGE);
    if (logoProps?.width && logoProps?.height) {
      logoH = Math.min(20, (logoW * logoProps.height) / logoProps.width);
    }
  } catch {
    // Keep safe height
  }
  const maxLogoY = pageHeight - 7.5 - logoH;
  const logoY = Math.max(footerLineY + 6.5, Math.min(maxLogoY, pageHeight - 26));
  doc.addImage(LOGONEW_IMAGE, "JPEG", (pageWidth - logoW) / 2, logoY, logoW, logoH);

  return doc;
}
