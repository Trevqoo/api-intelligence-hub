import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const brandDir = path.resolve(process.cwd(), 'public/brand');

interface ExportSpec {
  source: string;
  target: string;
  width: number;
  height: number;
}

const specs: ExportSpec[] = [
  { source: 'logo-horizontal-light.svg', target: 'logo-horizontal-light.png', width: 720, height: 128 },
  { source: 'logo-horizontal-dark.svg', target: 'logo-horizontal-dark.png', width: 720, height: 128 },
  { source: 'logo-mark.svg', target: 'logo-mark.png', width: 256, height: 256 },
  { source: 'logo-mark-dark.svg', target: 'logo-mark-dark.png', width: 256, height: 256 },
  { source: 'app-icon.svg', target: 'app-icon-512.png', width: 512, height: 512 },
  { source: 'app-icon.svg', target: 'app-icon-192.png', width: 192, height: 192 },
  { source: 'favicon.svg', target: 'favicon-32x32.png', width: 32, height: 32 },
  { source: 'favicon.svg', target: 'favicon-16x16.png', width: 16, height: 16 },
  { source: 'social-preview.svg', target: 'og-image.png', width: 1200, height: 630 },
];

async function run() {
  for (const spec of specs) {
    const srcPath = path.join(brandDir, spec.source);
    const dstPath = path.join(brandDir, spec.target);
    const svgBuffer = await fs.readFile(srcPath);
    await sharp(svgBuffer, { density: 300 })
      .resize(spec.width, spec.height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toFile(dstPath);
    console.log(`Exported ${spec.target} (${spec.width}x${spec.height})`);
  }
}

run().catch((err) => {
  console.error('Failed to export brand PNGs:', err);
  process.exit(1);
});
