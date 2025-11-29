import { Document, Packer, Paragraph, TextRun } from "docx";
import FileSaver from "file-saver";
import { jsPDF } from "jspdf";

// Handle variation in module export (some environments export the function as default, others as a property)
const saveAs = (FileSaver as any).saveAs || FileSaver;

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the Data URL prefix (e.g., "data:application/pdf;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const downloadAsDocx = async (content: string, filename: string) => {
  // Split content by newlines to create paragraphs
  const lines = content.split('\n');
  
  const children = lines.map(line => {
    return new Paragraph({
      children: [
        new TextRun({
          text: line,
          size: 24, // 12pt
        }),
      ],
      spacing: {
        after: 120, // spacing after paragraph
      }
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `[SAFE]_${filename.split('.')[0]}.docx`);
};

export const downloadAsText = (content: string, filename: string) => {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  saveAs(blob, `[SAFE]_${filename.split('.')[0]}.txt`);
};

export const downloadAsPdf = (content: string, filename: string) => {
  // Create new PDF
  const doc = new jsPDF();
  
  // Basic configuration for text wrapping
  const splitText = doc.splitTextToSize(content, 180); // 180mm width (A4 is 210mm)
  
  // Note: Standard jsPDF only supports ASCII. For Chinese characters, you technically need to add a custom font.
  // However, specifically for this demo without external font files, it might render garbage for Chinese if a font isn't loaded.
  // In a real production app, you would load a Chinese .ttf file here.
  // For now, we will assume standard font usage, but warn about limitations or recommend DOCX for complex formatting.
  
  let y = 15;
  const lineHeight = 7;
  const pageHeight = doc.internal.pageSize.height;

  for (let i = 0; i < splitText.length; i++) {
    if (y > pageHeight - 15) {
      doc.addPage();
      y = 15;
    }
    doc.text(splitText[i], 15, y);
    y += lineHeight;
  }

  doc.save(`[SAFE]_${filename.split('.')[0]}.pdf`);
};