import Link from 'next/link';
import { BrandLogo, BrandMarkSvg } from '@/components/brand/BrandLogo';
import { LanguageToggle, ThemeToggle } from '@/components/ui/Controls';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const SCALE_SIZES = [16, 24, 32, 64, 128];

const PALETTE = [
  { name: 'Deep Navy', hex: '#081A44', text: 'text-white' },
  { name: 'Royal Blue', hex: '#155DFC', text: 'text-white' },
  { name: 'Electric Blue', hex: '#087CFF', text: 'text-white' },
  { name: 'Cyan', hex: '#16D5F3', text: 'text-[#081A44]' },
  { name: 'Cool White', hex: '#F8FAFF', text: 'text-[#081A44]' },
  { name: 'Neutral Slate', hex: '#64748B', text: 'text-white' },
];

export default function BrandShowcasePage() {
  return (
    <div className="min-h-screen bg-[var(--surface-bg)] px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-[#1D315C]">
          <Link href="/" className="inline-flex items-center">
            <BrandLogo size="md" />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>

        <main className="space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            Brand Identity & Visual System
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">
            API Intelligence Hub — Original Brand Assets
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Softly rounded interlocking hexagonal ribbon emblem housing three ascending analytics bars, a flowing API
            intelligence path, and three connection nodes — engineered in clean scalable SVG with transparent backgrounds.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Light Surface Lockup</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex h-36 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFF] p-6">
                <img src="/brand/logo-horizontal-light.svg" alt="API Intelligence Hub Light Logo" className="h-12 w-auto" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dark Surface Lockup</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#1D315C] bg-[#081A44] p-6">
                <img src="/brand/logo-horizontal-dark.svg" alt="API Intelligence Hub Dark Logo" className="h-12 w-auto" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Optical Legibility Scale Check (16px – 128px)</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-wrap items-end gap-6 rounded-xl border border-slate-200 bg-[#F8FAFF] p-6">
              {SCALE_SIZES.map((px) => (
                <div key={px} className="flex flex-col items-center gap-2">
                  <BrandMarkSvg size={px} />
                  <span className="text-[11px] font-mono text-slate-500">{px}px</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-6 rounded-xl border border-[#1D315C] bg-[#081A44] p-6">
              {SCALE_SIZES.map((px) => (
                <div key={px} className="flex flex-col items-center gap-2">
                  <BrandMarkSvg size={px} inverted />
                  <span className="text-[11px] font-mono text-slate-300">{px}px</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Monochrome Marks</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div className="flex h-24 items-center justify-center rounded-xl bg-[#F8FAFF] border border-slate-200">
                <img src="/brand/logo-mono-dark.svg" alt="Monochrome Dark" className="h-12 w-12" />
              </div>
              <div className="flex h-24 items-center justify-center rounded-xl bg-[#081A44]">
                <img src="/brand/logo-mono-light.svg" alt="Monochrome Light" className="h-12 w-12" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Compact Nav & App Icon</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-around py-4">
              <img src="/brand/logo-compact.svg" alt="Compact Nav Logo" className="h-9 w-auto" />
              <img src="/brand/app-icon.svg" alt="App Icon" className="h-16 w-16 rounded-2xl shadow-md" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Social Preview (OG)</CardTitle>
            </CardHeader>
            <CardContent>
              <img
                src="/brand/social-preview.svg"
                alt="Social Preview"
                className="w-full rounded-xl border border-slate-200 dark:border-[#1D315C]"
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Brand Color Tokens</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {PALETTE.map((c) => (
              <div
                key={c.hex}
                className="rounded-xl border border-slate-200 p-3 dark:border-[#1D315C]"
                style={{ backgroundColor: c.hex }}
              >
                <p className={`text-xs font-semibold ${c.text}`}>{c.name}</p>
                <p className={`mt-1 font-mono text-[11px] opacity-85 ${c.text}`}>{c.hex}</p>
              </div>
            ))}
          </CardContent>
        </Card>
        </main>
      </div>
    </div>
  );
}
