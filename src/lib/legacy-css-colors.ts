import { converter, parse } from "culori";
import postcss, { type Plugin as PostcssPlugin } from "postcss";
import type { Plugin as VitePlugin } from "vite";

const toRgb = converter("rgb");

/** Keep the same colours, but emit syntax understood by Windows 7's Chrome 109. */
export function rgbParts(value: string) {
  try {
    const parsed = parse(value);
    if (!parsed) return undefined;
    const rgb = toRgb(parsed);
    const channels = [rgb.r, rgb.g, rgb.b].map((n) => Math.round(Math.max(0, Math.min(1, n)) * 255));
    return { channels: channels.join(", "), alpha: rgb.alpha ?? 1 };
  } catch {
    return undefined;
  }
}

export function legacyCssColors(): PostcssPlugin {
  return {
    postcssPlugin: "deck-legacy-colours",
    OnceExit(root) {
      // Tailwind v4 wraps translucent token utilities in `@supports (color: color-mix(in lab, red, red))`,
      // which Windows 7's Chrome 109 skips (and CSS nesting inside rules fails before Chrome 112).
      // Unwrap those blocks so the rewritten sRGB `rgba(var(--*-rgb), ...)` declarations take effect.
      root.walkAtRules("supports", (atRule) => {
        if (/color-mix/i.test(atRule.params) && atRule.nodes) {
          for (const child of atRule.nodes) {
            atRule.before(child.clone());
          }
          atRule.remove();
        }
      });

      // Channel variables preserve theme switching and translucent token utilities.
      root.walkDecls((decl) => {
        if (decl.prop.endsWith("-rgb") || decl.prop.endsWith("-alpha")) return;
        const parts = rgbParts(decl.value);
        const alias = /^var\((--[\w-]+)\)$/.exec(decl.value.trim());
        if (decl.prop.startsWith("--") && (parts || alias?.[1])) {
          decl.cloneBefore({ prop: `${decl.prop}-rgb`, value: parts?.channels ?? `var(${alias?.[1]}-rgb)` });
          decl.cloneBefore({ prop: `${decl.prop}-alpha`, value: parts ? String(parts.alpha) : `var(${alias?.[1]}-alpha)` });
        }
        decl.value = decl.value.replace(/(?:oklch|oklab)\([^()]+\)/g, (colour) => {
          const result = rgbParts(colour);
          return result ? `rgba(${result.channels}, ${result.alpha})` : colour;
        });
        decl.value = decl.value.replace(
          /color-mix\(in (?:oklab|oklch|srgb|lab),\s*var\((--[\w-]+)\)\s*([\d.]+)%,\s*transparent\)/g,
          (_, token: string, percentage: string) => `rgba(var(${token}-rgb), calc(var(${token}-alpha, 1) * ${Number(percentage) / 100}))`,
        );
        decl.value = decl.value.replace(
          /color-mix\(in (?:oklab|oklch|srgb|lab),\s*([^,()]+)\s+([\d.]+)%,\s*transparent\)/gi,
          (match, rawColor: string, percentage: string) => {
            if (/^currentcolor$/i.test(rawColor.trim())) return "currentColor";
            const result = rgbParts(rawColor.trim());
            if (!result) return match;
            const alpha = +(result.alpha * (Number(percentage) / 100)).toFixed(4);
            return `rgba(${result.channels}, ${alpha})`;
          },
        );
        // Gradient interpolation hints and currentColor mixing are also newer than Chrome 109.
        decl.value = decl.value
          .replace(/\s+in (?:oklab|oklch|srgb|lab)\b/gi, "")
          .replace(/color-mix\(in (?:oklab|oklch|srgb|lab),\s*currentcolor\s*[\d.]+%,\s*transparent\)/gi, "currentColor")
          // Chrome 109 does not support CSS `infinity` in `calc()` (used by Tailwind v4 `rounded-full`).
          .replace(/calc\(infinity\s*\*\s*1px\)/gi, "9999px");
      });
    },
  };
}

/** Transforms final CSS text so Windows 7 Chrome 109 renders every color, translucency, and pill radius. */
export function transformLegacyCss(css: string): string {
  return postcss([legacyCssColors()]).process(css, { from: undefined }).css;
}

/** Vite plugin running after @tailwindcss/vite[pre] (before CSS-to-JS wrapping) and on build CSS assets. */
export function legacyCssColorsVitePlugin(): VitePlugin {
  return {
    name: "deck-legacy-css-colors",
    transform(code, id) {
      const cleanId = id.split("?")[0] ?? id;
      if (!cleanId.endsWith(".css")) return null;
      if (/^\s*(?:import|export|const|let|var)\b|__oj_updateStyle|createHotContext/.test(code)) return null;
      if (!/(?:oklch|oklab|color-mix|infinity)/i.test(code)) return null;
      return { code: transformLegacyCss(code), map: null };
    },
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === "asset" && chunk.fileName.endsWith(".css") && typeof chunk.source === "string") {
          chunk.source = transformLegacyCss(chunk.source);
        }
      }
    },
  };
}