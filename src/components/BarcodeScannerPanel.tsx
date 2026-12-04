import React, {useEffect, useId, useRef, useState} from 'react';
import {Html5Qrcode, Html5QrcodeSupportedFormats} from 'html5-qrcode';
import {Camera, CameraOff, Loader2, RefreshCw, ScanBarcode, Search} from 'lucide-react';

interface BarcodeScannerPanelProps {
  onBarcodeDetected: (barcode: string) => void;
  isLookingUp: boolean;
  lookupNotice?: {
    type: 'info' | 'success' | 'warning';
    text: string;
  } | null;
}

const SAMPLE_BARCODE = '049000042566';

export const BarcodeScannerPanel: React.FC<BarcodeScannerPanelProps> = ({
  onBarcodeDetected,
  isLookingUp,
  lookupNotice,
}) => {
  const uniqueId = useId().replace(/:/g, '');
  const readerId = `bite-scanner-${uniqueId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const detectedOnceRef = useRef(false);
  const mountedRef = useRef(true);

  const [cameraState, setCameraState] = useState<
    'initializing' | 'active' | 'unavailable'
  >('initializing');
  const [cameraError, setCameraError] = useState<string>('');
  const [manualCode, setManualCode] = useState('');
  const [retryCounter, setRetryCounter] = useState(0);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    scannerRef.current = null;
    try {
      const state = instance.getState();
      // State 2 = SCANNING, 3 = PAUSED
      if (state === 2 || state === 3) {
        await instance.stop();
      }
    } catch {
      // Ignore stop errors if stream was already terminated
    }
    try {
      instance.clear();
    } catch {
      // Ignore DOM cleanup errors
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    detectedOnceRef.current = false;

    const startCamera = async () => {
      setCameraState('initializing');
      setCameraError('');

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        if (mountedRef.current) {
          setCameraState('unavailable');
          setCameraError(
            'Camera access is unavailable in this browser or preview window. Enter a barcode manually below or try the sample code.'
          );
        }
        return;
      }

      try {
        const scanner = new Html5Qrcode(readerId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
          ],
          verbose: false,
        });
        scannerRef.current = scanner;

        await scanner.start(
          {facingMode: 'environment'},
          {
            fps: 10,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
              const width = Math.max(
                180,
                Math.min(280, Math.floor(viewfinderWidth * 0.82))
              );
              const height = Math.max(
                96,
                Math.min(130, Math.floor(viewfinderHeight * 0.45))
              );
              return {width, height};
            },
            aspectRatio: 1.5,
          },
          (decodedText) => {
            if (detectedOnceRef.current || !mountedRef.current) return;
            detectedOnceRef.current = true;
            void stopScanner();
            onBarcodeDetected(decodedText);
          },
          () => {
            // Frame had no barcode; ignore quietly
          }
        );

        if (mountedRef.current) {
          setCameraState('active');
        } else {
          void stopScanner();
        }
      } catch (err) {
        await stopScanner();
        if (!mountedRef.current) return;

        const message =
          err instanceof Error ? err.message : String(err ?? '');
        const lower = message.toLowerCase();

        if (
          lower.includes('permission') ||
          lower.includes('notallowed') ||
          lower.includes('denied')
        ) {
          setCameraError(
            'Camera access was blocked or denied (common inside embedded preview iframes). You can enter any retail barcode below or test with the sample barcode.'
          );
        } else if (lower.includes('notfound') || lower.includes('no camera')) {
          setCameraError(
            'No rear camera was detected on this device. Enter a barcode manually below or try the sample barcode.'
          );
        } else {
          setCameraError(
            'Could not open the rear camera in this view. Enter a barcode manually below or use the sample barcode to test offline caching.'
          );
        }
        setCameraState('unavailable');
      }
    };

    void startCamera();

    return () => {
      mountedRef.current = false;
      void stopScanner();
    };
  }, [readerId, retryCounter]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned || isLookingUp) return;
    void stopScanner();
    onBarcodeDetected(cleaned);
  };

  const handleTrySample = () => {
    if (isLookingUp) return;
    setManualCode(SAMPLE_BARCODE);
    void stopScanner();
    onBarcodeDetected(SAMPLE_BARCODE);
  };

  return (
    <div className="space-y-4">
      {/* Camera Viewport or Graceful Fallback */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950">
        <div
          id={readerId}
          className={
            cameraState === 'unavailable'
              ? 'hidden'
              : 'w-full min-h-[220px] [&>video]:object-cover'
          }
        />

        {cameraState === 'initializing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-zinc-950/90 px-6 py-8 text-center text-zinc-200">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            <p className="text-sm font-medium">Starting rear camera…</p>
            <p className="text-xs text-zinc-400">
              Supports UPC-A, UPC-E, EAN-13, and EAN-8 food barcodes
            </p>
          </div>
        )}

        {cameraState === 'active' && (
          <div className="flex items-center justify-between bg-zinc-900/95 px-4 py-2.5 text-xs text-zinc-300">
            <span className="flex items-center gap-2">
              <Camera className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              Align barcode inside the frame
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              UPC · EAN
            </span>
          </div>
        )}

        {cameraState === 'unavailable' && (
          <div className="bg-zinc-50 dark:bg-zinc-900/90 px-5 py-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <CameraOff className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Camera scanner unavailable here
                </p>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {cameraError}
                </p>
                <button
                  type="button"
                  onClick={() => setRetryCounter((c) => c + 1)}
                  className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry camera access
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lookup Feedback Notice */}
      {lookupNotice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            lookupNotice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : lookupNotice.type === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
              : 'border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
          }`}
        >
          {lookupNotice.text}
        </div>
      )}

      {/* Manual Barcode Entry & Sample Barcode Test */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`manual-barcode-${uniqueId}`}
            className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Manual Barcode Entry
          </label>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Offline cache first · Open Food Facts
          </span>
        </div>

        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <ScanBarcode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              id={`manual-barcode-${uniqueId}`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Enter UPC / EAN digits…"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 pl-10 pr-3.5 text-[16px] font-mono text-zinc-950 dark:text-zinc-50 placeholder:font-sans placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={!manualCode.trim() || isLookingUp}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap"
          >
            {isLookingUp ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Look Up
          </button>
        </form>

        <button
          type="button"
          onClick={handleTrySample}
          disabled={isLookingUp}
          className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/70 px-4 text-sm font-medium text-zinc-800 dark:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
        >
          <ScanBarcode className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Try Sample Barcode ({SAMPLE_BARCODE})</span>
        </button>
      </div>
    </div>
  );
};
