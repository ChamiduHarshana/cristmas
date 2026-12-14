import * as THREE from 'three';

export interface ProceduralTextures {
  snowAlbedo: THREE.CanvasTexture;
  cobbleAlbedo: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  candyStripeAlbedo: THREE.CanvasTexture;
  awningAlbedo: THREE.CanvasTexture;
  northPolePlaque: THREE.CanvasTexture;
  cocoaSignAlbedo: THREE.CanvasTexture;
  carolSignAlbedo: THREE.CanvasTexture;
  castleStoneAlbedo: THREE.CanvasTexture;
  landingPadAlbedo: THREE.CanvasTexture;
  giftFloorAlbedo: THREE.CanvasTexture;
  snowflakeSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Soft Winter Snow Albedo with subtle ice crystal variation
  const [snowCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#d7e7f8';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 0.7 + Math.random() * 2.2;
    sCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(168, 204, 240, 0.25)';
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();
  }
  const snowAlbedo = new THREE.CanvasTexture(snowCanvas);
  snowAlbedo.colorSpace = THREE.SRGBColorSpace;
  snowAlbedo.wrapS = THREE.RepeatWrapping;
  snowAlbedo.wrapT = THREE.RepeatWrapping;
  snowAlbedo.repeat.set(22, 22);
  snowAlbedo.anisotropy = maxAnisotropy;

  // 2. Frost-kissed Cobblestone Path Texture
  const [cobbleCanvas, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#24324d';
  cCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 6;
  const rw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (rw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * rw + offset + 3;
      const by = r * rh + 3;
      const shade = 44 + ((r * 7 + c * 13) % 24);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 14}, ${shade + 36})`;
      cCtx.beginPath();
      cCtx.roundRect(bx, by, rw - 6, rh - 6, 5);
      cCtx.fill();
    }
  }
  const cobbleAlbedo = new THREE.CanvasTexture(cobbleCanvas);
  cobbleAlbedo.colorSpace = THREE.SRGBColorSpace;
  cobbleAlbedo.wrapS = THREE.RepeatWrapping;
  cobbleAlbedo.wrapT = THREE.RepeatWrapping;
  cobbleAlbedo.repeat.set(4, 16);
  cobbleAlbedo.anisotropy = maxAnisotropy;

  // 3. Textured Evergreen Bark
  const [barkCanvas, bCtx] = makeCanvas(128, 256);
  bCtx.fillStyle = '#3b261b';
  bCtx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 180; i++) {
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(26, 15, 10, 0.45)' : 'rgba(92, 64, 48, 0.35)';
    const x = Math.random() * 128;
    const y = Math.random() * 256;
    bCtx.fillRect(x, y, 3 + Math.random() * 4, 18 + Math.random() * 34);
  }
  const barkAlbedo = new THREE.CanvasTexture(barkCanvas);
  barkAlbedo.colorSpace = THREE.SRGBColorSpace;
  barkAlbedo.wrapS = THREE.RepeatWrapping;
  barkAlbedo.wrapT = THREE.RepeatWrapping;
  barkAlbedo.anisotropy = maxAnisotropy;

  // 4. Diagonal Candy Cane Stripe Texture
  const [candyCanvas, kCtx] = makeCanvas(128, 128);
  kCtx.fillStyle = '#f8fafc';
  kCtx.fillRect(0, 0, 128, 128);
  kCtx.fillStyle = '#e11d48';
  for (let i = -128; i < 256; i += 32) {
    kCtx.beginPath();
    kCtx.moveTo(i, 0);
    kCtx.lineTo(i + 16, 0);
    kCtx.lineTo(i + 144, 128);
    kCtx.lineTo(i + 128, 128);
    kCtx.closePath();
    kCtx.fill();
  }
  const candyStripeAlbedo = new THREE.CanvasTexture(candyCanvas);
  candyStripeAlbedo.colorSpace = THREE.SRGBColorSpace;
  candyStripeAlbedo.wrapS = THREE.RepeatWrapping;
  candyStripeAlbedo.wrapT = THREE.RepeatWrapping;
  candyStripeAlbedo.repeat.set(1, 5);
  candyStripeAlbedo.anisotropy = maxAnisotropy;

  // 5. Striped Holiday Stall Awning Texture
  const [awningCanvas, aCtx] = makeCanvas(256, 128);
  for (let i = 0; i < 8; i++) {
    aCtx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fef3c7';
    aCtx.fillRect(i * 32, 0, 32, 128);
  }
  const awningAlbedo = new THREE.CanvasTexture(awningCanvas);
  awningAlbedo.colorSpace = THREE.SRGBColorSpace;
  awningAlbedo.anisotropy = maxAnisotropy;

  // 6. North Pole Postbox Gold Emblem Plaque
  const [plaqueCanvas, pCtx] = makeCanvas(256, 96);
  pCtx.fillStyle = '#7f1d1d';
  pCtx.fillRect(0, 0, 256, 96);
  pCtx.strokeStyle = '#fbbf24';
  pCtx.lineWidth = 6;
  pCtx.strokeRect(6, 6, 244, 84);
  pCtx.fillStyle = '#fef08a';
  pCtx.font = 'bold 28px Georgia, serif';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('NORTH POLE', 128, 40);
  pCtx.font = 'bold 16px sans-serif';
  pCtx.fillStyle = '#fde68a';
  pCtx.fillText('EXPRESS MAIL', 128, 68);
  const northPolePlaque = new THREE.CanvasTexture(plaqueCanvas);
  northPolePlaque.colorSpace = THREE.SRGBColorSpace;
  northPolePlaque.anisotropy = maxAnisotropy;

  // 7. Hot Cocoa & Treats Wooden Booth Signboard
  const [cocoaCanvas, coCtx] = makeCanvas(384, 112);
  coCtx.fillStyle = '#3b1f12';
  coCtx.fillRect(0, 0, 384, 112);
  coCtx.strokeStyle = '#fbbf24';
  coCtx.lineWidth = 5;
  coCtx.strokeRect(6, 6, 372, 100);
  coCtx.fillStyle = '#fef3c7';
  coCtx.font = 'bold 30px Georgia, serif';
  coCtx.textAlign = 'center';
  coCtx.textBaseline = 'middle';
  coCtx.fillText('HOT COCOA & TREATS', 192, 44);
  coCtx.font = '600 16px sans-serif';
  coCtx.fillStyle = '#fca5a5';
  coCtx.fillText('WARM MUGS · SUGAR COOKIES', 192, 78);
  const cocoaSignAlbedo = new THREE.CanvasTexture(cocoaCanvas);
  cocoaSignAlbedo.colorSpace = THREE.SRGBColorSpace;
  cocoaSignAlbedo.anisotropy = maxAnisotropy;

  // 8. Carol & Music Corner Signboard
  const [carolCanvas, caCtx] = makeCanvas(384, 112);
  caCtx.fillStyle = '#0f2342';
  caCtx.fillRect(0, 0, 384, 112);
  caCtx.strokeStyle = '#7dd3fc';
  caCtx.lineWidth = 5;
  caCtx.strokeRect(6, 6, 372, 100);
  caCtx.fillStyle = '#e0f2fe';
  caCtx.font = 'bold 28px Georgia, serif';
  caCtx.textAlign = 'center';
  caCtx.textBaseline = 'middle';
  caCtx.fillText('CAROL & MUSIC CORNER', 192, 44);
  caCtx.font = '600 15px sans-serif';
  caCtx.fillStyle = '#fde68a';
  caCtx.fillText('WINTER CHIMES · TAP TO PLAY', 192, 78);
  const carolSignAlbedo = new THREE.CanvasTexture(carolCanvas);
  carolSignAlbedo.colorSpace = THREE.SRGBColorSpace;
  carolSignAlbedo.anisotropy = maxAnisotropy;

  // 8B. Fairy-Tale Winter Castle Frosted Ashlar Stonework
  const [castleCanvas, csCtx] = makeCanvas(256, 256);
  csCtx.fillStyle = '#bccde0';
  csCtx.fillRect(0, 0, 256, 256);
  const cRows = 8;
  const cCols = 4;
  const cw = 256 / cCols;
  const ch = 256 / cRows;
  for (let r = 0; r < cRows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cCols; c++) {
      const bx = c * cw + offset + 2;
      const by = r * ch + 2;
      const base = 178 + ((r * 11 + c * 17) % 28);
      csCtx.fillStyle = `rgb(${base - 8}, ${base + 2}, ${Math.min(255, base + 18)})`;
      csCtx.fillRect(bx, by, cw - 4, ch - 4);
      csCtx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      csCtx.fillRect(bx, by, cw - 4, 3);
    }
  }
  const castleStoneAlbedo = new THREE.CanvasTexture(castleCanvas);
  castleStoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  castleStoneAlbedo.wrapS = THREE.RepeatWrapping;
  castleStoneAlbedo.wrapT = THREE.RepeatWrapping;
  castleStoneAlbedo.repeat.set(3, 3);
  castleStoneAlbedo.anisotropy = maxAnisotropy;

  // 8C. Santa Castle Landing Pad Star Medallion Texture
  const [padCanvas, lpCtx] = makeCanvas(256, 256);
  lpCtx.clearRect(0, 0, 256, 256);
  const padGrad = lpCtx.createRadialGradient(128, 128, 16, 128, 128, 124);
  padGrad.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
  padGrad.addColorStop(0.65, 'rgba(125, 211, 252, 0.16)');
  padGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  lpCtx.fillStyle = padGrad;
  lpCtx.beginPath();
  lpCtx.arc(128, 128, 124, 0, Math.PI * 2);
  lpCtx.fill();

  lpCtx.strokeStyle = '#fbbf24';
  lpCtx.lineWidth = 4;
  lpCtx.beginPath();
  lpCtx.arc(128, 128, 108, 0, Math.PI * 2);
  lpCtx.stroke();

  lpCtx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
  lpCtx.setLineDash([10, 8]);
  lpCtx.lineWidth = 2.5;
  lpCtx.beginPath();
  lpCtx.arc(128, 128, 86, 0, Math.PI * 2);
  lpCtx.stroke();
  lpCtx.setLineDash([]);

  // 8-point compass star in center
  lpCtx.fillStyle = 'rgba(254, 240, 138, 0.65)';
  lpCtx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 58 : 18;
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) lpCtx.moveTo(px, py);
    else lpCtx.lineTo(px, py);
  }
  lpCtx.closePath();
  lpCtx.fill();

  const landingPadAlbedo = new THREE.CanvasTexture(padCanvas);
  landingPadAlbedo.colorSpace = THREE.SRGBColorSpace;
  landingPadAlbedo.anisotropy = maxAnisotropy;

  // 8D. Royal Sapphire & Gold Inlaid Marble Tile Texture for Secret Gift Room
  const [floorCanvas, gfCtx] = makeCanvas(256, 256);
  gfCtx.fillStyle = '#0f1c36';
  gfCtx.fillRect(0, 0, 256, 256);
  const gfTile = 64;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const dark = (r + c) % 2 === 0;
      gfCtx.fillStyle = dark ? '#11213f' : '#182c52';
      gfCtx.fillRect(c * gfTile + 2, r * gfTile + 2, gfTile - 4, gfTile - 4);
      gfCtx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
      gfCtx.lineWidth = 1.5;
      gfCtx.strokeRect(c * gfTile + 4, r * gfTile + 4, gfTile - 8, gfTile - 8);
    }
  }
  const giftFloorAlbedo = new THREE.CanvasTexture(floorCanvas);
  giftFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  giftFloorAlbedo.wrapS = THREE.RepeatWrapping;
  giftFloorAlbedo.wrapT = THREE.RepeatWrapping;
  giftFloorAlbedo.repeat.set(5, 5);
  giftFloorAlbedo.anisotropy = maxAnisotropy;

  // 9. Soft Glowing Snowflake / Sparkle Sprite
  const [flakeCanvas, fCtx] = makeCanvas(64, 64);
  const grad = fCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(224, 242, 254, 0.8)');
  grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
  fCtx.fillStyle = grad;
  fCtx.fillRect(0, 0, 64, 64);
  const snowflakeSprite = new THREE.CanvasTexture(flakeCanvas);
  snowflakeSprite.colorSpace = THREE.SRGBColorSpace;

  // 10. Soft Contact Shadow Sprite
  const [shadowCanvas, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(4, 9, 24, 0.55)');
  shGrad.addColorStop(0.6, 'rgba(4, 9, 24, 0.2)');
  shGrad.addColorStop(1, 'rgba(4, 9, 24, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    snowAlbedo,
    cobbleAlbedo,
    barkAlbedo,
    candyStripeAlbedo,
    awningAlbedo,
    northPolePlaque,
    cocoaSignAlbedo,
    carolSignAlbedo,
    castleStoneAlbedo,
    landingPadAlbedo,
    giftFloorAlbedo,
    snowflakeSprite,
    contactShadow,
    dispose: () => {
      snowAlbedo.dispose();
      cobbleAlbedo.dispose();
      barkAlbedo.dispose();
      candyStripeAlbedo.dispose();
      awningAlbedo.dispose();
      northPolePlaque.dispose();
      cocoaSignAlbedo.dispose();
      carolSignAlbedo.dispose();
      castleStoneAlbedo.dispose();
      landingPadAlbedo.dispose();
      giftFloorAlbedo.dispose();
      snowflakeSprite.dispose();
      contactShadow.dispose();
    },
  };
}
