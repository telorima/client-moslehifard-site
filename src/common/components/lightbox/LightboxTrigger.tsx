// src/common/components/lightbox/LightboxTrigger.tsx
'use client';
/**
 * Makes the picture inside it open in the nearest `LightboxGroup`.
 *
 * `children` is the picture itself — a server-rendered `next/image` passed through, so the
 * image, its `sizes` and its `alt` stay exactly what the Server Component decided and only
 * this thin button ships to the browser.
 *
 * `src` is the ORIGINAL upload, not the `next/image` variant on the page: the page's copy is
 * sized for its frame, and the lightbox exists to show more than the frame does.
 *
 * What the lightbox SHOWS is never that original either: `slides.ts` turns it into
 * optimizer copies when the lightbox opens (the originals run to 9449 px wide, and handing
 * those to the carousel is what crashed a phone on a fast swipe).
 *
 * ═══ ITS ACCESSIBLE NAME ═════════════════════════════════════════════════════════
 * With no `label`, the button is named by its content — the image's own `alt`, which is
 * never empty for a real photograph (`CardPlate` states that contract). Pass `label` where
 * the picture inside is decorative (`alt=""`), as the dashboard's upload preview is, or the
 * button would have no name at all.
 *
 * Placeholders are NEVER wrapped: a bigger copy of "not uploaded yet" is not a picture of
 * anything, and it would sit in the prev/next set between real photographs.
 *
 * With no group above it, or with `enabled={false}`, it renders the picture alone rather
 * than a button that does nothing.
 */
import { use, useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/common/lib/utils';
import { lightboxTriggerVariants } from '../variants/lightbox';
import { LightboxContext } from './LightboxGroup';

export interface LightboxTriggerProps {
  /** The full-size image URL the lightbox opens. */
  src: string;
  /** The slide's description — the same sentence as the picture's own `alt`. */
  alt: string;
  /** The button's accessible name, when the picture inside does not supply one. */
  label?: string;
  /** `false` renders the picture alone, unregistered — e.g. a preview still uploading. */
  enabled?: boolean;
  className?: string;
  children: ReactNode;
}

export function LightboxTrigger({
  src,
  alt,
  label,
  enabled = true,
  className,
  children,
}: LightboxTriggerProps) {
  const context = use(LightboxContext);
  const group = enabled ? context : null;
  const id = useId();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!group || !node) return;
    return group.register(id, { node, src, alt });
  }, [group, id, src, alt]);

  if (!group) return children;

  return (
    <button
      ref={ref}
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      className={cn(lightboxTriggerVariants(), className)}
      onClick={() => group.open(id)}
    >
      {children}
    </button>
  );
}
