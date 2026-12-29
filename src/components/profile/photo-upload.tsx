"use client";

import { ImageUp, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { uploadPhoto } from "@/lib/actions/profile";
import { PHOTO_MAX_BYTES, PHOTO_SIZE } from "@/lib/photos";
import { initialActionState } from "@/lib/types";

/** Side of the square preview, in CSS pixels. */
const VIEW = 240;
const MAX_ZOOM = 4;
/** The picked image is first scaled so its short side is at most this (less memory, better downscaling). */
const WORK_SIDE = 1024;
/** Larger files are refused before decoding. */
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const KEY_STEP = 10;

type Source = { canvas: HTMLCanvasElement; width: number; height: number };
/** Zoom (1 = the short side fills the square) and the image's top-left corner in preview pixels. */
type Crop = { zoom: number; x: number; y: number };

type Props = {
  lang: Locale;
  /** A photo is showing already: the button says "Upload another photo". */
  active: boolean;
  copy: Dictionary["avatar"]["photo"];
  cancelLabel: string;
};

/**
 * "Upload a photo": the person picks an image, moves and zooms it in a
 * square, and the browser saves a 256 × 256 WebP (JPEG where WebP encoding
 * is missing). The original file, and its metadata (location, camera), never
 * leave the device.
 */
export function PhotoUpload({ lang, active, copy, cancelLabel }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [opening, setOpening] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 });
  const [saving, startSaving] = useTransition();

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Same file again later must fire "change" again.
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error(copy.tooLarge);
      return;
    }
    setOpening(true);
    const loaded = await loadImage(file);
    setOpening(false);
    if (!loaded) {
      toast.error(copy.unreadable);
      return;
    }
    setCrop(centered(loaded));
    setSource(loaded);
  }

  function save() {
    if (!source) return;
    startSaving(async () => {
      const blob = await encode(source, crop);
      if (!blob) {
        toast.error(copy.unreadable);
        return;
      }
      const formData = new FormData();
      formData.set("lang", lang);
      formData.set("photo", blob, blob.type === "image/webp" ? "photo.webp" : "photo.jpg");
      // Called directly (not through useActionState): the profile remounts
      // this card when the photo changes, and the toast must still show.
      const result = await uploadPhoto(initialActionState, formData);
      if (result.status === "success") {
        if (result.message) toast.success(result.message);
        setSource(null);
      } else if (result.message) {
        toast.error(result.message);
      }
    });
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={pick}
      />
      <Button variant="outline" size="sm" disabled={opening} onClick={() => inputRef.current?.click()}>
        {opening ? <Loader2 className="animate-spin" aria-hidden /> : <ImageUp aria-hidden />}
        {active ? copy.uploadAnother : copy.upload}
      </Button>

      <AlertDialog
        open={source !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setSource(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.cropTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.cropHint}</AlertDialogDescription>
          </AlertDialogHeader>
          {source && <CropArea source={source} crop={crop} onChange={setCrop} copy={copy} />}
          <p className="text-xs text-muted-foreground">{copy.rules}</p>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>{cancelLabel}</AlertDialogCancel>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="animate-spin" aria-hidden />}
              {copy.saveCrop}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** The square preview (drag, arrow keys, + and −) and the zoom slider. */
function CropArea({
  source,
  crop,
  onChange,
  copy,
}: {
  source: Source;
  crop: Crop;
  onChange: (crop: Crop) => void;
  copy: Dictionary["avatar"]["photo"];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; startX: number; startY: number; crop: Crop } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const side = Math.round(VIEW * Math.min(window.devicePixelRatio || 1, 3));
    if (canvas.width !== side) {
      canvas.width = side;
      canvas.height = side;
    }
    draw(ctx, source, crop, side);
  }, [source, crop]);

  const move = (dx: number, dy: number) => onChange(clamp(source, { ...crop, x: crop.x + dx, y: crop.y + dy }));
  const zoom = (value: number) => onChange(zoomTo(source, crop, value));

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={copy.cropArea}
        style={{ width: VIEW, height: VIEW }}
        className="cursor-grab touch-none rounded-2xl bg-muted ring-1 ring-foreground/10 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, crop };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          onChange(
            clamp(source, {
              ...start.crop,
              x: start.crop.x + event.clientX - start.startX,
              y: start.crop.y + event.clientY - start.startY,
            }),
          );
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onWheel={(event) => zoom(crop.zoom * Math.exp(-event.deltaY * 0.002))}
        onKeyDown={(event) => {
          const actions: Record<string, () => void> = {
            ArrowLeft: () => move(KEY_STEP, 0),
            ArrowRight: () => move(-KEY_STEP, 0),
            ArrowUp: () => move(0, KEY_STEP),
            ArrowDown: () => move(0, -KEY_STEP),
            "+": () => zoom(crop.zoom + 0.25),
            "=": () => zoom(crop.zoom + 0.25),
            "-": () => zoom(crop.zoom - 0.25),
          };
          const run = actions[event.key];
          if (!run) return;
          event.preventDefault();
          run();
        }}
      />
      <label className="flex w-full max-w-60 items-center gap-2">
        <ZoomOut className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="sr-only">{copy.zoom}</span>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => zoom(Number(event.target.value))}
          className="h-6 w-full cursor-pointer accent-primary"
        />
        <ZoomIn className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </label>
    </div>
  );
}

/** Decodes the file (photo rotation applied) into a canvas whose short side is at most WORK_SIDE. */
async function loadImage(file: File): Promise<Source | null> {
  const toSource = (image: CanvasImageSource, width: number, height: number): Source | null => {
    if (!width || !height) return null;
    const scale = Math.min(1, WORK_SIDE / Math.min(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { canvas, width: canvas.width, height: canvas.height };
  };

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
      return toSource(bitmap, bitmap.width, bitmap.height);
    } finally {
      bitmap.close();
    }
  } catch {
    // Some browsers decode a few formats only through <img>.
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return toSource(image, image.naturalWidth, image.naturalHeight);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Preview pixels per source pixel at zoom 1: the short side fills the square. */
const baseScale = (source: Source) => VIEW / Math.min(source.width, source.height);

/** Keeps the square covered: the image never leaves a gap at an edge. */
function clamp(source: Source, crop: Crop): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom));
  const scale = baseScale(source) * zoom;
  const minX = VIEW - source.width * scale;
  const minY = VIEW - source.height * scale;
  return { zoom, x: Math.min(0, Math.max(minX, crop.x)), y: Math.min(0, Math.max(minY, crop.y)) };
}

function centered(source: Source): Crop {
  const scale = baseScale(source);
  return { zoom: 1, x: (VIEW - source.width * scale) / 2, y: (VIEW - source.height * scale) / 2 };
}

/** Zooms around the center of the square. */
function zoomTo(source: Source, crop: Crop, value: number): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, value));
  const before = baseScale(source) * crop.zoom;
  const after = baseScale(source) * zoom;
  const cx = (VIEW / 2 - crop.x) / before;
  const cy = (VIEW / 2 - crop.y) / before;
  return clamp(source, { zoom, x: VIEW / 2 - cx * after, y: VIEW / 2 - cy * after });
}

/** Draws the crop into a square canvas of `side` pixels: the preview and the saved photo use the same math. */
function draw(ctx: CanvasRenderingContext2D, source: Source, crop: Crop, side: number) {
  const k = side / VIEW;
  const scale = baseScale(source) * crop.zoom * k;
  ctx.clearRect(0, 0, side, side);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source.canvas, crop.x * k, crop.y * k, source.width * scale, source.height * scale);
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** The saved photo: WebP, or JPEG on white where the browser cannot encode WebP. */
async function encode(source: Source, crop: Crop): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, source, crop, PHOTO_SIZE);

  for (const quality of [0.85, 0.7]) {
    const webp = await toBlob(canvas, "image/webp", quality);
    if (webp?.type !== "image/webp") break;
    if (webp.size <= PHOTO_MAX_BYTES) return webp;
  }
  const flat = document.createElement("canvas");
  flat.width = PHOTO_SIZE;
  flat.height = PHOTO_SIZE;
  const flatCtx = flat.getContext("2d");
  if (!flatCtx) return null;
  flatCtx.fillStyle = "#ffffff";
  flatCtx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
  flatCtx.drawImage(canvas, 0, 0);
  const jpeg = await toBlob(flat, "image/jpeg", 0.85);
  return jpeg?.type === "image/jpeg" && jpeg.size <= PHOTO_MAX_BYTES ? jpeg : null;
}
