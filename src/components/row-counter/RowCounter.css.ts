import { kboDetails, themeVars } from "../../styles/lagrange.css";
import { style } from "@vanilla-extract/css";

export const container = style({
  display: "flex",
  flexDirection: "column",
  gap: "1.2rem",
  padding: "0.5rem 0"
});

export const toggleSection = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.6rem"
});

export const toggleLabel = style({
  fontSize: kboDetails.fontSize.base,
  color: kboDetails.color.textPlaceholder,
  transition: "color 0.15s",
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize.md }
  }
});

export const toggleLabelActive = style({
  color: themeVars.semantic.color.content.primary,
  fontWeight: 600
});

export const colorDisplay = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.5rem",
  fontSize: kboDetails.fontSize.lg,
  color: themeVars.semantic.color.content.secondary,
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize.xl }
  }
});

export const swatch = style({
  display: "inline-block",
  width: 28,
  height: 28,
  borderRadius: kboDetails.radius.sm,
  border: kboDetails.softRule,
  flexShrink: 0,
  "@media": {
    "(min-width: 768px)": { width: 32, height: 32 }
  }
});

export const counterSection = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.4rem",
  padding: "1rem 0"
});

export const counterRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "1.2rem"
});

export const counterButton = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 48,
  height: 48,
  borderRadius: "50%",
  border: `1px solid ${kboDetails.color.border}`,
  background: themeVars.semantic.color.surface.raised,
  fontSize: "1.4rem",
  color: themeVars.semantic.color.content.primary,
  cursor: "pointer",
  transition: "background 0.1s",
  userSelect: "none",
  ":hover": { background: themeVars.semantic.color.selection.surface },
  ":disabled": {
    opacity: 0.3,
    cursor: "default"
  },
  "@media": {
    "(min-width: 768px)": { width: 52, height: 52 }
  }
});

export const counterValue = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  minWidth: 120,
  cursor: "pointer",
  userSelect: "none"
});

export const counterNum = style({
  fontSize: "2.5rem",
  fontWeight: 700,
  lineHeight: 1.1,
  color: themeVars.semantic.color.content.primary
});

export const counterUnit = style({
  fontSize: kboDetails.fontSize.base,
  color: kboDetails.color.textMuted,
  marginTop: "0.1rem"
});

export const totalText = style({
  fontSize: kboDetails.fontSize.base,
  color: kboDetails.color.textMuted,
  padding: "8px 0"
});

export const stitchSection = style({
  borderTop: `1px solid ${kboDetails.color.border}`,
  paddingTop: "1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.6rem"
});

export const stockinetteRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
});

export const radioGroup = style({
  width: "fit-content",
  marginInline: "auto"
});

export const stitchType = style({
  textAlign: "center",
  fontSize: kboDetails.fontSize.xl,
  fontWeight: 600,
  color: themeVars.semantic.color.content.primary,
  padding: "0.3rem 0",
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize["2xl"] }
  }
});

export const counterButtonWrap = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.2rem"
});
