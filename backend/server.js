import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { Document, Packer, Paragraph, TextRun } from 'docx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

const tempDir = path.join(__dirname, 'temp');
const uploadsDir = path.join(tempDir, 'uploads');
const outputsDir = path.join(tempDir, 'outputs');
[ tempDir, uploadsDir, outputsDir ].forEach((p) => fs.mkdirSync(p, { recursive: true }));

const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadsDir); },
  filename: function (req, file, cb) { cb(null, `${Date.now()}-${file.originalname}`); },
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

// in-memory job store
const jobs = new Map(); // jobId -> { status, filePath, originalName, outputPath, expireAt, error }

async function convertToZip(record) {
  const zip = new JSZip();
  const fileBuffer = fs.readFileSync(record.filePath);
  zip.file(record.originalName, fileBuffer);
  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const base = path.basename(record.originalName, path.extname(record.originalName));
  const outPath = path.join(outputsDir, `${base}.zip`);
  fs.writeFileSync(outPath, zipBuffer);
  return outPath;
}

async function convertToPdf(record) {
  try {
    const ext = path.extname(record.originalName).toLowerCase();
    const base = path.basename(record.originalName, ext);
    const outPath = path.join(outputsDir, `${base}.pdf`);

    // If already PDF, just copy
    if (ext === '.pdf') {
      fs.copyFileSync(record.filePath, outPath);
      return outPath;
    }

    // If text file -> create PDF with text content
    if (ext === '.txt' || ext === '.md') {
      console.log(`Converting text file: ${record.originalName} to PDF`);
      const text = fs.readFileSync(record.filePath, 'utf8');
      console.log(`Text content length: ${text.length} characters`);
      
      // Clean the text: replace tabs with spaces and remove other problematic characters
      const cleanText = text
        .replace(/\t/g, '    ') // Replace tabs with 4 spaces
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove control characters
        .replace(/\r\n/g, '\n') // Normalize line endings
        .replace(/\r/g, '\n');
      
      console.log(`Cleaned text length: ${cleanText.length} characters`);
      
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontSize = 12;
      const lineHeight = fontSize * 1.2;
      const margin = 50;
      const pageWidth = 595.28; // A4 width
      const pageHeight = 841.89; // A4 height
      const maxWidth = pageWidth - 2 * margin;

      const lines = cleanText.split('\n');
      console.log(`Number of lines: ${lines.length}`);
      
      let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (y < margin + lineHeight) {
          currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        
        // Skip empty lines or add a small space
        if (!line.trim()) {
          y -= lineHeight / 2;
          continue;
        }
        
        // Check if line contains unsupported characters and replace them
        let safeLine = line;
        try {
          font.widthOfTextAtSize(line, fontSize);
        } catch (error) {
          console.log(`Line contains unsupported characters, replacing: ${line.substring(0, 50)}...`);
          // Replace unsupported characters with spaces or similar ASCII characters
          safeLine = line.replace(/[^\x00-\x7F]/g, ' '); // Replace non-ASCII with spaces
        }
        
        if (!safeLine.trim()) {
          y -= lineHeight / 2;
          continue;
        }
        
        const textWidth = font.widthOfTextAtSize(safeLine, fontSize);
        if (textWidth > maxWidth) {
          // Simple word wrapping
          const words = safeLine.split(' ');
          let currentLine = '';
          for (const word of words) {
            const testLine = currentLine + (currentLine ? ' ' : '') + word;
            const testWidth = font.widthOfTextAtSize(testLine, fontSize);
            if (testWidth > maxWidth && currentLine) {
              currentPage.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
              y -= lineHeight;
              if (y < margin + lineHeight) {
                currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
                y = pageHeight - margin;
              }
              currentLine = word;
            } else {
              currentLine = testLine;
            }
          }
          if (currentLine) {
            currentPage.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
            y -= lineHeight;
          }
        } else {
          currentPage.drawText(safeLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
          y -= lineHeight;
        }
      }

      console.log(`PDF generation completed, saving to: ${outPath}`);
      const pdfBytes = await pdfDoc.save();
      fs.writeFileSync(outPath, pdfBytes);
      console.log(`PDF file saved successfully, size: ${pdfBytes.length} bytes`);
      return outPath;
    }

    // If image -> embed into PDF (fit to page)
    const mimeMap = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
    if (mimeMap[ext]) {
      console.log(`Converting image file: ${record.originalName} to PDF`);
      const pdfDoc = await PDFDocument.create();
      const bytes = fs.readFileSync(record.filePath);
      let embedded;
      if (ext === '.png') embedded = await pdfDoc.embedPng(bytes);
      else embedded = await pdfDoc.embedJpg(bytes);
      const page = pdfDoc.addPage();
      const { width, height } = embedded.scale(1);
      const pageWidth = page.getWidth();
      const pageHeight = page.getHeight();
      const scale = Math.min(pageWidth / width, pageHeight / height, 1);
      const imgWidth = width * scale;
      const imgHeight = height * scale;
      page.drawImage(embedded, { x: (pageWidth - imgWidth) / 2, y: (pageHeight - imgHeight) / 2, width: imgWidth, height: imgHeight });
      const pdfBytes = await pdfDoc.save();
      fs.writeFileSync(outPath, pdfBytes);
      return outPath;
    }

    // Fallback: write a one-page PDF with filename text
    console.log(`Unsupported format for PDF conversion: ${ext}, creating fallback PDF`);
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    page.drawText(`Unsupported direct PDF source: ${record.originalName}`, { x: 50, y: 700, size: 12, font, color: rgb(0, 0, 0) });
    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(outPath, pdfBytes);
    return outPath;
  } catch (error) {
    console.error('PDF conversion error:', error);
    throw error;
  }
}

async function convertToDocx(record) {
  const ext = path.extname(record.originalName).toLowerCase();
  const base = path.basename(record.originalName, ext);
  const outPath = path.join(outputsDir, `${base}.docx`);

  // If txt/md: read text and create docx paragraphs
  if (ext === '.txt' || ext === '.md') {
    const text = fs.readFileSync(record.filePath, 'utf8');
    const paragraphs = text.split(/\r?\n/).map(line => 
      new Paragraph({
        children: [new TextRun({ text: line || ' ', size: 24 })]
      })
    );
    const doc = new Document({ 
      sections: [{ 
        properties: {}, 
        children: paragraphs 
      }] 
    });
    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync(outPath, buffer);
    return outPath;
  }

  // Fallback: simple doc with file name
  const doc = new Document({ 
    sections: [{ 
      properties: {}, 
      children: [ 
        new Paragraph({
          children: [new TextRun({ text: `Unsupported to DOCX: ${record.originalName}`, size: 24 })]
        })
      ] 
    }] 
  });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outPath, buffer);
  return outPath;
}

app.post('/api/convert', upload.single('file'), async (req, res) => {
  try {
    const { targetFormat } = req.body;
    if (!req.file) return res.status(400).json({ error: '缺少文件' });
    if (!targetFormat) return res.status(400).json({ error: '缺少目标格式' });

    const jobId = uuidv4();
    const record = {
      status: 'processing',
      filePath: req.file.path,
      originalName: req.file.originalname,
      outputPath: null,
      expireAt: Date.now() + 30 * 60 * 1000,
      error: null,
    };
    jobs.set(jobId, record);

    setTimeout(async () => {
      try {
        if (targetFormat === 'zip') {
          record.outputPath = await convertToZip(record);
        } else if (targetFormat === 'pdf') {
          record.outputPath = await convertToPdf(record);
        } else if (targetFormat === 'docx') {
          record.outputPath = await convertToDocx(record);
        } else {
          throw new Error('暂不支持的目标格式');
        }
        record.status = 'done';
        record.outputName = path.basename(record.outputPath);
      } catch (e) {
        record.status = 'failed';
        record.error = e?.message || '转换失败';
      }
    }, 200);

    res.json({ jobId });
  } catch (e) {
    res.status(500).json({ error: '服务器错误' });
  }
});

app.get('/api/convert/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: '任务不存在' });
  if (job.status === 'done') {
    const fileId = path.basename(job.outputPath);
    return res.json({ status: 'done', downloadUrl: `/api/download/${encodeURIComponent(fileId)}`, outputName: job.outputName });
  }
  if (job.status === 'failed') return res.json({ status: 'failed', error: job.error || '失败' });
  res.json({ status: job.status });
});

app.get('/api/download/:fileId', (req, res) => {
  const fileId = req.params.fileId;
  const filePath = path.join(outputsDir, fileId);
  if (!fs.existsSync(filePath)) return res.status(404).send('Not found');
  res.download(filePath);
});

// simple cleanup
setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs.entries()) {
    if (job.expireAt < now) {
      try { if (job.filePath && fs.existsSync(job.filePath)) fs.unlinkSync(job.filePath); } catch {}
      try { if (job.outputPath && fs.existsSync(job.outputPath)) fs.unlinkSync(job.outputPath); } catch {}
      jobs.delete(id);
    }
  }
}, 10 * 60 * 1000);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`convert service listening on :${PORT}`));
