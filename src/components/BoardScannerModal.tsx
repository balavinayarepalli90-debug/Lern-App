import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Sliders, Check, RotateCw, Camera } from 'lucide-react';
import type { GroundedSource, SubjectHub } from '../types/study';
import { scanBoardImage } from '../services/geminiService';

interface BoardScannerModalProps {
  subject: SubjectHub;
  onClose: () => void;
  onSaveSource: (newSource: GroundedSource) => void;
}

export const BoardScannerModal: React.FC<BoardScannerModalProps> = ({
  subject,
  onClose,
  onSaveSource,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [fileName, setFileName] = useState(
    `Board_Scan_${subject.germanName.replace(/\s+/g, '_')}.jpg`
  );
  const [hasCustomImage, setHasCustomImage] = useState(false);

  useEffect(() => {
    if (!hasCustomImage) {
      setFileName(`Board_Scan_${subject.germanName.replace(/\s+/g, '_')}.jpg`);
    }
  }, [subject.id, subject.germanName, hasCustomImage]);
  const [deskewDeg, setDeskewDeg] = useState(-3.5);
  const [brightness, setBrightness] = useState(118);
  const [contrast, setContrast] = useState(128);
  const [cropMargin, setCropMargin] = useState(6);
  const [isHomework, setIsHomework] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [ocrResult, setOcrResult] = useState<{
    title: string;
    transcribedText: string;
    formulas: string[];
    fachbegriffe: string[];
    engine: 'gemini' | 'local';
    notice?: string;
  } | null>(null);

  // Render simulated shadowy/tilted blackboard or uploaded image with real client-side canvas deskew + contrast enhancement
  const renderCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#F7F6F2';
    ctx.fillRect(0, 0, w, h);

    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    ctx.translate(w / 2, h / 2);
    ctx.rotate((deskewDeg * Math.PI) / 180);

    const padX = (cropMargin / 100) * w;
    const padY = (cropMargin / 100) * h;
    const drawW = w - padX * 2;
    const drawH = h - padY * 2;

    if (hasCustomImage && loadedImageRef.current) {
      ctx.drawImage(loadedImageRef.current, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      // Realistic classroom chalkboard sample so users can immediately see deskew, auto-crop & contrast live
      ctx.fillStyle = '#25352E';
      ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
      ctx.strokeStyle = '#8C7A5B';
      ctx.lineWidth = 6;
      ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);

      ctx.fillStyle = '#F4F3EE';
      ctx.font = 'bold 18px "Source Serif 4", Georgia, serif';
      if (subject.id === 'biology') {
        ctx.fillText('Biologie 8 — Nährstoffe & Verdauung', -drawW / 2 + 22, -drawH / 2 + 38);
        ctx.font = '13px "IBM Plex Mono", monospace';
        ctx.fillText('1) Stärke -> Amylase -> Maltose -> Glukose', -drawW / 2 + 22, -drawH / 2 + 78);
        ctx.fillText('2) Eiweiß -> Pepsin (salzsauer!) -> Aminosäuren', -drawW / 2 + 22, -drawH / 2 + 112);
        ctx.fillText('3) Fett -> Galle (Emulgierung) + Lipase', -drawW / 2 + 22, -drawH / 2 + 146);
        ctx.fillText('   -> Glycerin + Fettsäuren (Kapillaren)', -drawW / 2 + 22, -drawH / 2 + 174);
        ctx.fillStyle = '#E6D6A8';
        ctx.fillText('Merke: Beobachtung ≠ Deutung · Bleistift & Lineal!', -drawW / 2 + 22, -drawH / 2 + 222);
      } else if (['german', 'english', 'history', 'politische_bildung'].includes(subject.id)) {
        ctx.fillText(`${subject.germanName} 8 — ${subject.unitName.slice(0, 26)}`, -drawW / 2 + 22, -drawH / 2 + 38);
        ctx.font = '13px "IBM Plex Mono", monospace';
        ctx.fillText('1) BBB-3: Behauptung · Begründung · Beispiel', -drawW / 2 + 22, -drawH / 2 + 78);
        ctx.fillText('2) Textbeleg: Seite & Zeile angeben (S./Z.)', -drawW / 2 + 22, -drawH / 2 + 116);
        ctx.fillText('3) Operator genau lesen (Erkläre / Beurteile)', -drawW / 2 + 22, -drawH / 2 + 154);
        ctx.fillStyle = '#E6D6A8';
        ctx.fillText('Merke: Fachbegriffe + klarer Schlusssatz!', -drawW / 2 + 22, -drawH / 2 + 222);
      } else if (subject.id === 'math') {
        ctx.fillText(`Mathematik 8 — ${subject.unitName.slice(0, 26)}`, -drawW / 2 + 22, -drawH / 2 + 38);
        ctx.font = '13px "IBM Plex Mono", monospace';
        ctx.fillText('1) Lineare Funktion: f(x) = m · x + n', -drawW / 2 + 22, -drawH / 2 + 78);
        ctx.fillText('2) Steigung: m = (y2 - y1) / (x2 - x1)', -drawW / 2 + 22, -drawH / 2 + 116);
        ctx.fillText('3) Kreis: U = 2·π·r · A = π·r²', -drawW / 2 + 22, -drawH / 2 + 154);
        ctx.fillStyle = '#E6D6A8';
        ctx.fillText('Merke: Rechenweg + Einheit + Antwortsatz!', -drawW / 2 + 22, -drawH / 2 + 222);
      } else {
        ctx.fillText(`${subject.germanName} 8 — ${subject.unitName.slice(0, 26)}`, -drawW / 2 + 22, -drawH / 2 + 38);
        ctx.font = '14px "IBM Plex Mono", monospace';
        ctx.fillText('1) Hookesches Gesetz:  F = D · s   (D in N/cm)', -drawW / 2 + 22, -drawH / 2 + 78);
        ctx.fillText('   Umstellen:          s = F / D', -drawW / 2 + 22, -drawH / 2 + 104);
        ctx.fillText('2) Hebelgesetz:        F1 · l1 = F2 · l2', -drawW / 2 + 22, -drawH / 2 + 142);
        ctx.fillText('3) Flaschenzug:        F_Zug = F_G / n', -drawW / 2 + 22, -drawH / 2 + 178);
        ctx.fillStyle = '#E6D6A8';
        ctx.fillText('Merke: Einheit (N, cm) + Antwortsatz = +1,5 P.!', -drawW / 2 + 22, -drawH / 2 + 222);
      }
    }

    ctx.restore();

    // Auto-crop boundary guides
    ctx.strokeStyle = '#C62828';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.setLineDash([]);
  };

  useEffect(() => {
    renderCanvas();
  }, [deskewDeg, brightness, contrast, cropMargin, hasCustomImage, subject.id, subject.unitName]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          loadedImageRef.current = img;
          setHasCustomImage(true);
          setDeskewDeg(0);
          renderCanvas();
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setHasCustomImage(false);
    }
  };

  const handleAutoEnhance = () => {
    setDeskewDeg(0);
    setBrightness(124);
    setContrast(136);
    setCropMargin(4);
  };

  const handleRunOcr = async () => {
    setScanning(true);
    try {
      const dataUrl = canvasRef.current?.toDataURL('image/jpeg', 0.85);
      const res = await scanBoardImage({
        imageBase64: dataUrl,
        mimeType: 'image/jpeg',
        subjectName: subject.germanName,
        unitName: subject.unitName,
        fileName,
      });
      setOcrResult({
        title: res.data.title,
        transcribedText: res.data.transcribedText,
        formulas: res.data.formulas,
        fachbegriffe: res.data.fachbegriffe,
        engine: res.engine,
        notice: res.notice,
      });
    } finally {
      setScanning(false);
    }
  };

  const handleFileIntoHub = () => {
    const dataUrl = canvasRef.current?.toDataURL('image/jpeg', 0.8);
    const shortCit = `Scan ${new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}`;
    const newSource: GroundedSource = {
      id: `src-scan-${Date.now()}`,
      fileName,
      shortCitation: shortCit,
      type: isHomework ? 'homework' : 'board_scan',
      uploadedAt: new Date().toISOString().slice(0, 10),
      citedCount: 1,
      deskewed: true,
      isHomework,
      homeworkTopicId: isHomework ? subject.predictorTopics[0]?.id : undefined,
      homeworkStruggleCount: isHomework ? 0 : undefined,
      previewImageDataUrl: dataUrl,
      pages: [
        {
          pageNumber: 1,
          heading: ocrResult?.title || fileName,
          excerptDe:
            ocrResult?.transcribedText ||
            'Gescannter Tafelanschrieb mit Formeln und Fachbegriffen.',
          excerptEn:
            ocrResult?.transcribedText ||
            'Scanned board note transcribed and filed with page citation.',
          formulas: ocrResult?.formulas ?? subject.sources[0]?.pages[0]?.formulas ?? [],
          fachbegriffe: ocrResult?.fachbegriffe ?? subject.sources[0]?.pages[0]?.fachbegriffe ?? ['Fachbegriff'],
        },
      ],
    };
    onSaveSource(newSource);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Clean Blackboard and Worksheet Scanner"
      className="fixed inset-0 z-50 bg-[#1C1B19]/45 dark:bg-black/70 flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div className="w-full max-w-4xl rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] overflow-hidden max-h-[92vh] flex flex-col shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Clean Blackboard & Worksheet Scanner
            </h2>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
              Auto-crop, straighten/deskew, brighten contrast, and transcribe notes into {subject.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="p-1.5 rounded-md text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Live Canvas Preview & Upload */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] p-2">
              <canvas
                ref={canvasRef}
                width={540}
                height={320}
                data-testid="board-scanner-canvas"
                className="w-full h-auto rounded block"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]/60 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo / PDF</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleAutoEnhance}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Auto-Straighten & De-Shadow</span>
              </button>
            </div>
          </div>

          {/* Right: Deskew / Contrast Sliders & OCR Output */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                <Sliders className="w-3.5 h-3.5" />
                <span>Preprocessing Controls</span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#57534C] dark:text-[#A39E93] mb-1">
                  <span>Deskew / Straighten Angle</span>
                  <span className="font-mono tabular-nums">{deskewDeg.toFixed(1)}°</span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={deskewDeg}
                  onChange={(e) => setDeskewDeg(Number(e.target.value))}
                  aria-label="Deskew angle"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#57534C] dark:text-[#A39E93] mb-1">
                  <span>Brightness (Shadow Lift)</span>
                  <span className="font-mono tabular-nums">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={160}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  aria-label="Brightness"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#57534C] dark:text-[#A39E93] mb-1">
                  <span>Contrast (Chalk / Ink)</span>
                  <span className="font-mono tabular-nums">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={175}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  aria-label="Contrast"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#57534C] dark:text-[#A39E93] mb-1">
                  <span>Auto-Crop Margin</span>
                  <span className="font-mono tabular-nums">{cropMargin}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  value={cropMargin}
                  onChange={(e) => setCropMargin(Number(e.target.value))}
                  aria-label="Auto crop margin"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1C1B19] dark:text-[#F0EDE6] pt-1">
                <input
                  type="checkbox"
                  checked={isHomework}
                  onChange={(e) => setIsHomework(e.target.checked)}
                  className="accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
                <span>Tag as Homework Sheet (links to LEK Predictor)</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleRunOcr}
              disabled={scanning}
              className="w-full py-2.5 px-4 rounded-md bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold hover:bg-[#33312E] dark:hover:bg-[#E2DDD4] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" />
              <span>{scanning ? 'Transcribing Notes & Key Terms…' : 'Run OCR & Note Transcription'}</span>
            </button>

            {ocrResult && (
              <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#262420] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{ocrResult.title}</span>
                  <span className="font-mono text-[10px] text-[#57534C] dark:text-[#A39E93]">
                    {ocrResult.engine === 'gemini' ? 'Gemini Vision' : 'Local OCR'}
                  </span>
                </div>
                <p className="text-[#57534C] dark:text-[#A39E93] leading-relaxed">{ocrResult.transcribedText}</p>
                {ocrResult.formulas.length > 0 && (
                  <div className="pt-1 font-mono text-[11px] text-[#1C1B19] dark:text-[#F0EDE6]">
                    Key Rules: {ocrResult.formulas.join(' · ')}
                  </div>
                )}
                {ocrResult.notice && (
                  <p className="text-[11px] text-[#8B6D38] dark:text-[#E2B866]">{ocrResult.notice}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFileIntoHub}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C62828] text-white text-xs font-semibold hover:bg-[#A61E1E]"
          >
            <Check className="w-3.5 h-3.5" />
            <span>File into Grounded Sources</span>
          </button>
        </div>
      </div>
    </div>
  );
};
