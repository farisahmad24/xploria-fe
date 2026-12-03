import { useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

/** Isi baru mulai bergerak setelah layar lama hilang; samakan dengan index.css. */
const DELAY_MS = 90;
const DURATION_MS = 320;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Ganti layar secara bergantian: layar lama memudar hilang dulu, baru layar baru muncul,
 * sehingga judul dan isinya tidak saling menimpa.
 * Sidebar dan header dikecualikan lewat `view-transition-name` (lihat index.css).
 * Browser lama langsung berganti tanpa peralihan.
 */
export function withTransition(update: () => void) {
  if (!document.startViewTransition || reducedMotion()) {
    update();
    return;
  }
  const transition = document.startViewTransition(() => flushSync(update));
  // Klik menu berturut-turut membatalkan peralihan sebelumnya; itu bukan kesalahan.
  transition.ready.catch(() => undefined);
}

/** Bagian-bagian utama halaman; pembungkus tunggal tanpa latar dilewati. */
function pageBlocks(main: HTMLElement) {
  let root: Element = main;
  for (let depth = 0; depth < 3 && root.children.length === 1; depth++) {
    const only = root.children[0];
    if (getComputedStyle(only).backgroundColor !== 'rgba(0, 0, 0, 0)') break;
    root = only;
  }
  return [...root.children].filter((block) => (block as HTMLElement).offsetHeight > 0);
}

/**
 * Gulir ke atas setiap kali `pageKey` berubah. Judul halaman tetap di tempat,
 * isi di bawahnya naik sedikit bersamaan.
 * Memakai Web Animations, bukan `key` React, agar isian dan filter halaman tidak ter-reset.
 */
export function usePageTransition(pageKey: string) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const main = ref.current;
    if (!main) return;
    window.scrollTo({ top: 0 });
    if (reducedMotion()) return;

    // Animasi masuk milik kartu dilewati agar seluruh isi bergerak serempak.
    main.getAnimations({ subtree: true }).forEach((animation) => {
      if (animation instanceof CSSAnimation && /^fade-in/.test(animation.animationName)) animation.finish();
    });

    const [, ...content] = pageBlocks(main);
    const animations = content.map((block) =>
      // `backwards` saja: transform yang tertinggal akan merusak posisi dialog `fixed`.
      block.animate([{ transform: 'translateY(10px)' }, { transform: 'none' }], {
        duration: DURATION_MS,
        delay: DELAY_MS,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      })
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [pageKey]);

  return ref;
}
