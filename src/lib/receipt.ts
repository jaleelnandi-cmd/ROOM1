import { jsPDF } from "jspdf";
import type { Property, Stay } from "./store";
import { STARTECH_LOGO } from "./brand-image";

export function makeReceipt(stay: Stay, property: Property) {
  const doc = new jsPDF();
  const dark = "#12244d";
  doc.setProperties({ title: "StarTech Guest Registration", author: "StarTech" });
  doc.setFillColor("#06143F");
  doc.rect(0, 0, 210, 52, "F");
  doc.setFillColor("#00C8F8");
  doc.rect(0, 0, 210, 1.2, "F");
  doc.addImage(STARTECH_LOGO, "JPEG", 18, 9, 86, 86 * 210 / 824);
  doc.setFillColor("#FFF000");
  doc.rect(0, 51, 210, 1, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("GUEST REGISTRATION RECEIPT", 18, 42);
  doc.setTextColor(dark);
  doc.setFontSize(10);
  doc.text(`Registration ID: ${stay.id.slice(0, 8).toUpperCase()}`, 18, 67);
  doc.text(`Issued: ${new Date().toLocaleString()}`, 192, 67, { align: "right" });
  doc.setDrawColor(224, 231, 225);
  doc.line(18, 75, 192, 75);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(property.name, 18, 90);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 111, 108);
  doc.text(property.location, 18, 97);
  const rows: [string, string][] = [
    ["Guest name", stay.name], ["Mobile number", stay.mobile], ["Nationality", stay.nationality || "—"], ["Date of birth", stay.dob || "—"],
    ["ID type", stay.idType], ["ID number", stay.idNumber], ["Address", stay.address || "—"],
    ["Room number", stay.room], ["Check-in", new Date(stay.checkIn).toLocaleString()],
    ["Expected check-out", new Date(stay.checkOut).toLocaleString()],
    ["Purpose of visit", stay.purposeOfVisit || "—"],
    ["Advance payment", typeof stay.advancePayment === "number" ? `Rs. ${stay.advancePayment.toLocaleString("en-IN")}` : "—"],
    ["Status", stay.status === "active" ? "Checked in" : "Checked out"],
  ];
  let y = 116;
  for (const [label, value] of rows) {
    doc.setTextColor(103, 115, 110);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(label, 18, y);
    doc.setTextColor(dark);
    doc.setFont("helvetica", "bold");
    const lines = doc.splitTextToSize(String(value), 97);
    doc.text(lines, 88, y);
    y += Math.max(14, lines.length * 6 + 7);
    doc.setDrawColor(238, 241, 238);
    doc.line(18, y - 6, 192, y - 6);
  }
  doc.setFillColor(245, 248, 245);
  doc.roundedRect(18, 262, 174, 18, 3, 3, "F");
  doc.setTextColor(102, 115, 109);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Thank you for staying with us. Please keep this receipt for your records.", 105, 273, { align: "center" });

  const attachedPhotos = [
    ["Front of ID", stay.frontPhoto],
    ["Back of ID", stay.backPhoto],
    ["Guest live photo", stay.livePhoto],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));
  if (attachedPhotos.length) {
    doc.addPage();
    doc.setFillColor("#050B2A");
    doc.rect(0, 0, 210, 42, "F");
    doc.setFillColor("#35C7FF");
    doc.rect(0, 0, 210, 1.2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Attached ID Copy", 18, 24);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Captured with the guest registration", 18, 34);
    attachedPhotos.forEach(([label, image], index) => {
      const y = 58 + index * 72;
      doc.setTextColor("#12244d");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(label, 18, y);
      let photoWidth = 120;
      let photoHeight = 65;
      try {
        const props = doc.getImageProperties(image);
        if (props && props.width && props.height) photoHeight = Math.min(65, photoWidth * props.height / props.width);
      } catch { /* keep default thumbnail size */ }
      doc.addImage(image, "JPEG", 18, y + 7, photoWidth, photoHeight);
      doc.setDrawColor(224, 231, 225);
      doc.rect(18, y + 7, photoWidth, photoHeight);
    });
    doc.setTextColor(102, 115, 109);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("ID copy attached to this registration PDF.", 105, 288, { align: "center" });
  }
  return doc;
}
