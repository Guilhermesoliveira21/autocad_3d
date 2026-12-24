import { CanvasTexture, Color, RepeatWrapping, SRGBColorSpace } from "three";
import { hashString, seeded } from "../utils/grassDistribution";

export function createGrassTexture(primary: string, secondary: string, scale: number, rotation: number, width: number, depth: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const first = new Color(primary), second = new Color(secondary);
  context.fillStyle = primary; context.fillRect(0, 0, 256, 256);
  const random = seeded(hashString(`${primary}:${secondary}`));
  for (let index = 0; index < 950; index++) {
    const color = first.clone().lerp(second, random() * .75);
    context.strokeStyle = `#${color.getHexString()}`; context.globalAlpha = .22 + random() * .48; context.lineWidth = .45 + random() * 1.2;
    const x = random() * 256, y = random() * 256, length = 2 + random() * 7;
    context.beginPath(); context.moveTo(x, y); context.lineTo(x + (random() - .5) * 3, y - length); context.stroke();
  }
  context.globalAlpha = 1;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace; texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(Math.max(.25, width / Math.max(.15, scale)), Math.max(.25, depth / Math.max(.15, scale)));
  texture.rotation = rotation * Math.PI / 180; texture.center.set(.5, .5); texture.anisotropy = 4; texture.needsUpdate = true;
  return texture;
}
