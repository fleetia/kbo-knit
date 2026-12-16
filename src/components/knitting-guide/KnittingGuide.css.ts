import { kboDetails } from "../../styles/lagrange.css";
import { themeVars } from "@fleetia/lagrange/theme";
import { style } from "@vanilla-extract/css";

export const container = style({});

export const header = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0.5rem",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "0.6rem"
});

export const progress = style({
  fontSize: kboDetails.fontSize.base,
  color: kboDetails.color.textMuted
});

export const resume = style({
  maxWidth: "100%",
  whiteSpace: "normal",
  textAlign: "start",
  wordBreak: "keep-all"
});

export const current = style({
  background: themeVars.semantic.color.selection.surface,
  boxShadow: `inset 2px 0 ${themeVars.semantic.color.selection.indicator}`
});

export const list = style({
  position: "relative",
  fontSize: kboDetails.fontSize.base,
  lineHeight: 1.6,
  color: themeVars.semantic.color.content.secondary,
  fontFamily: "monospace",
  maxHeight: "60vh",
  overflowY: "auto",
  WebkitOverflowScrolling: "touch",
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize.md, maxHeight: 500 }
  }
});

export const row = style({
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  padding: "0.3rem",
  borderRadius: kboDetails.radius.sm,
  transition: "background 0.1s",
  cursor: "pointer",
  minHeight: 32,
  selectors: {
    "&:active": { background: themeVars.semantic.color.selection.surface }
  },
  "@media": {
    "(min-width: 768px)": {
      minHeight: "auto",
      padding: "0.2rem 0.4rem"
    }
  }
});

export const checked = style({
  opacity: 0.45,
  textDecoration: "line-through"
});

export const checkbox = style({
  width: 18,
  height: 18,
  cursor: "pointer",
  accentColor: themeVars.semantic.color.interaction.focus,
  flexShrink: 0,
  "@media": {
    "(min-width: 768px)": { width: 16, height: 16 }
  }
});

export const rowNum = style({
  width: 24,
  textAlign: "right",
  color: kboDetails.color.textFaint,
  flexShrink: 0,
  fontSize: kboDetails.fontSize.sm
});

export const swatch = style({
  display: "inline-block",
  width: 12,
  height: 12,
  borderRadius: 2,
  border: kboDetails.softRule,
  flexShrink: 0
});
