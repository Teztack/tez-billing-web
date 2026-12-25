"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "@/assets/icons";
import { Button, Modal } from "@/components/ui";

/*
  Scan with the phone's or laptop's camera (ADR-0005): QR codes and the usual barcodes, read by the browser's own
  BarcodeDetector (Chrome, Edge, Android). The camera stays on so several items can be scanned in a row; the same
  code is ignored for a moment so one item isn't added twice. Nothing leaves the browser.
*/

interface DetectedCode {
  rawValue: string;
}
interface Detector {
  detect(source: HTMLVideoElement): Promise<DetectedCode[]>;
}
type DetectorClass = new (opts: { formats: string[] }) => Detector;

const FORMATS = ["qr_code", "ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e"];
const SCAN_EVERY_MS = 250;
const SAME_CODE_MS = 1500;

const detectorClass = (): DetectorClass | null =>
  typeof window !== "undefined" && "BarcodeDetector" in window ? (window as unknown as { BarcodeDetector: DetectorClass }).BarcodeDetector : null;

function useCamera(isOn: boolean, onCode: (code: string) => void) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const latest = useRef(onCode);
  latest.current = onCode;
  useEffect(() => {
    const Klass = detectorClass();
    if (!isOn) return;
    if (!Klass) return setProblem("This browser can't read codes from the camera. Use Chrome or Edge, or the phone app.");
    let stream: MediaStream | null = null;
    let timer = 0;
    let last = { code: "", at: 0 };
    const detector = new Klass({ formats: FORMATS });
    const tick = async () => {
      const el = video.current;
      if (el && el.readyState >= 2) {
        const [hit] = await detector.detect(el).catch(() => []);
        const now = Date.now();
        if (hit && (hit.rawValue !== last.code || now - last.at > SAME_CODE_MS)) {
          last = { code: hit.rawValue, at: now };
          latest.current(hit.rawValue);
        }
      }
      timer = window.setTimeout(() => void tick(), SCAN_EVERY_MS);
    };
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        stream = s;
        if (video.current) video.current.srcObject = s;
        void tick();
      })
      .catch(() => setProblem("The camera couldn't be opened. Allow camera access for this site and try again."));
    return () => {
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [isOn]);
  return { video, problem };
}

function ScanDialog({ onClose, onCode }: { onClose: () => void; onCode: (code: string) => void }) {
  const [count, setCount] = useState(0);
  const { video, problem } = useCamera(true, (code) => {
    setCount((n) => n + 1);
    onCode(code);
  });
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Scan with the camera"
      description="Point at a barcode or QR code. Each scan adds one."
      footer={<Button onPress={onClose}>Done</Button>}
    >
      {problem ? (
        <p role="alert" className="text-sm text-danger">
          {problem}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <video ref={video} autoPlay playsInline muted className="aspect-video w-full rounded-control bg-fg object-cover" />
          <p role="status" className="text-sm text-muted">
            {count === 0 ? "Looking for a code…" : `${count} scanned`}
          </p>
        </div>
      )}
    </Modal>
  );
}

/** The camera button beside a scan box; each code read goes to `onCode` (as if typed and Enter pressed). */
export function CameraScanButton({ onCode }: { onCode: (code: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" label="Scan with the camera" onPress={() => setIsOpen(true)} className="px-3">
        <Camera aria-hidden />
      </Button>
      {isOpen ? <ScanDialog onClose={() => setIsOpen(false)} onCode={onCode} /> : null}
    </>
  );
}
