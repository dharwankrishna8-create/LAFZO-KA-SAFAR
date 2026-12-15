import { OFFICIAL_LOGO_PATH, type NoticeDesign, type Post } from '../types/app';
import { resolveMediaUrl } from './media';

export type CardThemeId = 'royal-midnight' | 'royal-white' | 'sapphire-paper';

interface CardPalette {
  id: CardThemeId;
  label: string;
  outerBg: string;
  outerAccent: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  brandText: string;
  badgeColor: string;
}

export const CARD_PALETTES: Record<CardThemeId, CardPalette> = {
  'royal-midnight': {
    id: 'royal-midnight',
    label: 'Royal Midnight',
    outerBg: '#0A2463',
    outerAccent: '#133C9A',
    cardBg: '#FFFFFF',
    cardBorder: '#DCE6FF',
    textPrimary: '#0C1B3A',
    textSecondary: '#4A5B82',
    brandText: '#DCE6FF',
    badgeColor: '#0A3EC2',
  },
  'royal-white': {
    id: 'royal-white',
    label: 'Crisp White',
    outerBg: '#EBF2FF',
    outerAccent: '#D5E4FF',
    cardBg: '#FFFFFF',
    cardBorder: '#BFD3FF',
    textPrimary: '#0C1B3A',
    textSecondary: '#475980',
    brandText: '#0A3EC2',
    badgeColor: '#0A3EC2',
  },
  'sapphire-paper': {
    id: 'sapphire-paper',
    label: 'Royal Ink',
    outerBg: '#08173D',
    outerAccent: '#0E2E7A',
    cardBg: '#F6F9FF',
    cardBorder: '#C7D8FF',
    textPrimary: '#091633',
    textSecondary: '#3E5280',
    brandText: '#FFFFFF',
    badgeColor: '#0A3EC2',
  },
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapParagraphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (para.trim() === '') {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        // Handle single very long word
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawVerifiedBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy);
  ctx.lineTo(cx - 1.5, cy + 4);
  ctx.lineTo(cx + 6, cy - 4);
  ctx.stroke();
  ctx.restore();
}

export async function renderShayariCards(
  post: Post,
  themeId: CardThemeId = 'royal-midnight',
  logoPath = OFFICIAL_LOGO_PATH
): Promise<string[]> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const palette = CARD_PALETTES[themeId];
  const width = 1080;
  const height = 1350; // 4:5 Instagram & WhatsApp friendly portrait ratio
  const cardX = 88;
  const cardW = width - cardX * 2;
  const contentPadX = 68;
  const textMaxW = cardW - contentPadX * 2;

  const [logoImg, resolvedAvatar] = await Promise.all([
    loadImage(logoPath),
    resolveMediaUrl(post.authorAvatar).then((u) => loadImage(u)),
  ]);

  // Measure lines on an offscreen canvas first to paginate long poems cleanly
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  const bodyFontSize = post.content.length < 180 ? 38 : post.content.length < 480 ? 33 : 29;
  const lineHeight = Math.round(bodyFontSize * 1.62);
  mCtx.font = `400 ${bodyFontSize}px "Noto Serif Devanagari", "Fraunces", "Noto Sans Devanagari", Georgia, serif`;

  const allLines = wrapParagraphs(mCtx, post.content || post.title || '', textMaxW);
  const maxLinesPerPage = post.title ? 14 : 16;
  const linePages: string[][] = [];

  if (allLines.length === 0) {
    linePages.push(['']);
  } else {
    for (let i = 0; i < allLines.length; i += maxLinesPerPage) {
      const slice = allLines.slice(i, i + maxLinesPerPage);
      // Trim trailing blank lines on page boundary
      while (slice.length > 1 && slice[0] === '') slice.shift();
      linePages.push(slice);
    }
  }

  const dateText = post.createdAt?.toDate
    ? post.createdAt.toDate().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });

  const dataUrls: string[] = [];

  for (let pageIdx = 0; pageIdx < linePages.length; pageIdx++) {
    const pageLines = linePages[pageIdx];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Outer Royal Blue gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, palette.outerBg);
    grad.addColorStop(1, palette.outerAccent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle geometric framing lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 32);
    ctx.stroke();

    // Calculate card height dynamically based on lines (minimum sleek card or taller for poems)
    const hasTitle = Boolean(post.title && pageIdx === 0);
    const headerBlockH = 110;
    const titleBlockH = hasTitle ? 68 : 0;
    const textBlockH = Math.max(180, pageLines.length * lineHeight);
    const footerInsideH = 56;
    const cardH = Math.min(height - 230, Math.max(460, headerBlockH + titleBlockH + textBlockH + footerInsideH + 80));
    const cardY = Math.round((height - cardH) / 2) - 20;

    // Card drop shadow + Crisp White Card
    ctx.save();
    ctx.shadowColor = 'rgba(4, 15, 48, 0.28)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    ctx.stroke();

    // Author Header inside card
    const avatarCx = cardX + contentPadX + 34;
    const avatarCy = cardY + 76;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, 34, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (resolvedAvatar) {
      ctx.drawImage(resolvedAvatar, avatarCx - 34, avatarCy - 34, 68, 68);
    } else {
      ctx.fillStyle = '#0A3EC2';
      ctx.fillRect(avatarCx - 34, avatarCy - 34, 68, 68);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((post.authorName || 'L').charAt(0).toUpperCase(), avatarCx, avatarCy + 2);
    }
    ctx.restore();

    // Author Name + Verified Tick + Username
    const nameX = avatarCx + 52;
    ctx.fillStyle = palette.textPrimary;
    ctx.font = '700 30px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const displayAuthor = post.authorName || 'लेखक';
    ctx.fillText(displayAuthor, nameX, avatarCy - 12);

    if (post.authorVerified) {
      const nameWidth = ctx.measureText(displayAuthor).width;
      drawVerifiedBadge(ctx, nameX + nameWidth + 24, avatarCy - 13, palette.badgeColor);
    }

    ctx.fillStyle = palette.textSecondary;
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`@${post.authorUsername} · ${post.category}`, nameX, avatarCy + 19);

    // Subtle hairline separator
    ctx.strokeStyle = 'rgba(10, 62, 194, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cardX + contentPadX, cardY + 132);
    ctx.lineTo(cardX + cardW - contentPadX, cardY + 132);
    ctx.stroke();

    // Title if first page
    let cursorY = cardY + 180;
    if (hasTitle) {
      ctx.fillStyle = palette.badgeColor;
      ctx.font = '700 32px "Noto Serif Devanagari", "Fraunces", serif';
      ctx.fillText(post.title, cardX + contentPadX, cursorY);
      cursorY += 62;
    }

    // Literary body text
    ctx.fillStyle = palette.textPrimary;
    ctx.font = `400 ${bodyFontSize}px "Noto Serif Devanagari", "Fraunces", "Noto Sans Devanagari", Georgia, serif`;
    ctx.textBaseline = 'top';
    for (const line of pageLines) {
      if (line !== '') {
        ctx.fillText(line, cardX + contentPadX, cursorY);
      }
      cursorY += lineHeight;
    }

    // Page indicator if multi-page
    if (linePages.length > 1) {
      ctx.fillStyle = palette.textSecondary;
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`पृष्ठ ${pageIdx + 1} / ${linePages.length}`, cardX + cardW - contentPadX, cardY + cardH - 44);
      ctx.textAlign = 'left';
    }

    // Official Lafzon Ka Safar Branding Bar directly below the white card (inspired by screenshot)
    const brandY = cardY + cardH + 34;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, cardX + 8, brandY - 6, 52, 52, 12);
      ctx.clip();
      ctx.drawImage(logoImg, cardX + 8, brandY - 6, 52, 52);
      ctx.restore();
    }

    ctx.fillStyle = palette.brandText;
    ctx.font = '700 27px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('लफ़्ज़ों का सफ़र · Lafzon Ka Safar', cardX + 76, brandY - 4);

    ctx.globalAlpha = 0.8;
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${dateText}  ·  हर लफ़्ज़ की अपनी एक कहानी`, cardX + 76, brandY + 28);
    ctx.globalAlpha = 1;

    dataUrls.push(canvas.toDataURL('image/png', 1.0));
  }

  return dataUrls;
}

export async function renderNoticeDesignToImage(
  design: NoticeDesign,
  format: 'image/png' | 'image/jpeg' = 'image/png'
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const width = 900;
  const height =
    design.aspectRatio === '1:1' ? 900 : design.aspectRatio === '4:3' ? 675 : 1200;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Background
  if (design.bgGradientTo) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, design.bgColor);
    grad.addColorStop(1, design.bgGradientTo);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = design.bgColor || '#FFFFFF';
  }
  ctx.fillRect(0, 0, width, height);

  // Outer Decorative Border
  if (design.borderWidth > 0) {
    ctx.strokeStyle = design.borderColor || '#0A3EC2';
    ctx.lineWidth = design.borderWidth * 2;
    ctx.strokeRect(
      design.borderWidth,
      design.borderWidth,
      width - design.borderWidth * 2,
      height - design.borderWidth * 2
    );
  }

  // Scale from 800-wide editor coordinates to export width
  const sx = width / 800;
  const baseEditorH = design.aspectRatio === '1:1' ? 800 : design.aspectRatio === '4:3' ? 600 : 1066;
  const sy = height / baseEditorH;

  for (const el of design.elements) {
    const ex = el.x * sx;
    const ey = el.y * sy;
    const ew = el.width * sx;
    const eh = el.height * sy;
    ctx.save();
    ctx.globalAlpha = el.opacity ?? 1;

    if (el.type === 'shape') {
      if (el.shapeKind === 'circle') {
        ctx.beginPath();
        ctx.ellipse(ex + ew / 2, ey + eh / 2, ew / 2, eh / 2, 0, 0, Math.PI * 2);
        if (el.bgColor) {
          ctx.fillStyle = el.bgColor;
          ctx.fill();
        }
        if (el.borderColor) {
          ctx.strokeStyle = el.borderColor;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else if (el.shapeKind === 'divider') {
        ctx.fillStyle = el.bgColor || el.color || '#0A3EC2';
        ctx.fillRect(ex, ey, ew, Math.max(2, eh));
      } else {
        drawRoundedRect(ctx, ex, ey, ew, eh, (el.borderRadius ?? 12) * sx);
        if (el.bgColor) {
          ctx.fillStyle = el.bgColor;
          ctx.fill();
        }
        if (el.borderColor) {
          ctx.strokeStyle = el.borderColor;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    } else if (el.type === 'image' && el.imageSrc) {
      const img = await loadImage(el.imageSrc);
      if (img) {
        drawRoundedRect(ctx, ex, ey, ew, eh, (el.borderRadius ?? 12) * sx);
        ctx.clip();
        ctx.drawImage(img, ex, ey, ew, eh);
      }
    } else if ((el.type === 'text' || el.type === 'badge') && el.text) {
      if (el.bgColor) {
        drawRoundedRect(ctx, ex, ey, ew, eh, (el.borderRadius ?? 10) * sx);
        ctx.fillStyle = el.bgColor;
        ctx.fill();
      }
      const fontSize = Math.round((el.fontSize ?? 24) * sx);
      const family =
        el.fontFamily === 'serif'
          ? '"Noto Serif Devanagari", "Fraunces", Georgia, serif'
          : el.fontFamily === 'mono'
            ? '"JetBrains Mono", monospace'
            : '"Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
      ctx.font = `${el.fontStyle || 'normal'} ${el.fontWeight || 'normal'} ${fontSize}px ${family}`;
      ctx.fillStyle = el.color || '#0C1B3A';
      ctx.textBaseline = 'top';
      const align = el.textAlign || 'center';
      ctx.textAlign = align;

      const lines = wrapParagraphs(ctx, el.text, ew - 16);
      const lh = Math.round(fontSize * 1.42);
      let ty = ey + 8;
      for (const line of lines) {
        const tx =
          align === 'center' ? ex + ew / 2 : align === 'right' ? ex + ew - 8 : ex + 8;
        ctx.fillText(line, tx, ty);
        if (el.textDecoration === 'underline' && line.trim()) {
          const w = ctx.measureText(line).width;
          const ux = align === 'center' ? tx - w / 2 : align === 'right' ? tx - w : tx;
          ctx.fillRect(ux, ty + fontSize + 2, w, 2);
        }
        ty += lh;
      }
    }
    ctx.restore();
  }

  // Clear community-created notice footer identification (Section 11 safety requirement)
  ctx.save();
  ctx.fillStyle = 'rgba(12, 27, 58, 0.72)';
  ctx.fillRect(0, height - 42, width, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 15px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'Community-Created Design · Lafzon Ka Safar Notice Board (Not an Official Gov/Institutional Order)',
    width / 2,
    height - 21
  );
  ctx.restore();

  return canvas.toDataURL(format, 0.92);
}
