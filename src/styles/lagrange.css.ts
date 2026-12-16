import { createTheme, globalStyle } from "@vanilla-extract/css";
import {
  createSelectIndicatorTexture,
  createThemeTokens,
  primitiveTokens,
  themeVars
} from "@fleetia/lagrange/theme";

const kboInk = "0, 0, 0";

const canvasBackground = `color-mix(in srgb, ${primitiveTokens.palette.paperRaised} 82%, ${primitiveTokens.palette.inkMuted})`;

globalStyle("body", { backgroundColor: canvasBackground });

export const kboTheme = createTheme(
  themeVars,
  createThemeTokens({
    semantic: {
      color: {
        surface: {
          canvas: canvasBackground,
          raised: "#ffffff",
          muted: "#f5f5f5"
        },
        content: {
          primary: "#333333",
          secondary: "#555555",
          accent: `rgb(${kboInk})`,
          onAccent: "#ffffff"
        },
        border: { strong: "#333333", subtle: "#dddddd" },
        interaction: {
          primary: "#000000",
          primaryHover: "#333333",
          focus: "#4a90d9",
          focusSurface: "#edf4fb"
        },
        selection: { indicator: "#000000", surface: "#f0f0f0" },
        status: {
          positive: "#286642",
          positiveSurface: "#edf5ef",
          critical: "#c0392b",
          criticalSurface: "#fbeeed"
        }
      },
      typography: {
        family: {
          display:
            '"KboDiamondGothic", "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          ui: '"KboDiamondGothic", "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        }
      },
      dimension: { control: "2.5rem", row: "2rem" },
      material: { canvasTexture: "none" }
    },
    component: {
      control: { selectIndicator: createSelectIndicatorTexture("#333333") }
    }
  })
);

export { themeVars };

const inkAt = (opacity: number) => `rgba(${kboInk}, ${opacity / 100})`;

// App-specific details with no equivalent in the Lagrange theme.
export const kboDetails = {
  color: {
    textMuted: "#888",
    textPlaceholder: "#999",
    textFaint: "#bbb",
    textDark: "#1a1a1a",
    border: "#e5e5e5"
  },
  radius: { sm: "4px", md: "8px", lg: "12px" },
  fontSize: {
    xs: "0.65rem",
    sm: "0.7rem",
    base: "0.75rem",
    md: "0.8rem",
    lg: "0.85rem",
    xl: "0.9rem",
    "2xl": "0.95rem",
    "4xl": "1.3rem",
    "5xl": "1.6rem"
  },
  cardShadow: `0 2px 8px ${inkAt(6)}`,
  labelShadow: `0 1px 2px ${inkAt(50)}`,
  softRule: `1px solid ${inkAt(10)}`
};
