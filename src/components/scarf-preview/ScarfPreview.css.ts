import { kboDetails, themeVars } from "../../styles/lagrange.css";
import { style, globalStyle } from "@vanilla-extract/css";

export const container = style({});

export const header = style({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "0.6rem"
});

export const stats = style({
  fontSize: kboDetails.fontSize.base,
  color: kboDetails.color.textMuted,
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize.md }
  }
});

export const scarf = style({
  display: "flex",
  flexDirection: "column",
  borderRadius: kboDetails.radius.md,
  overflow: "hidden",
  boxShadow: kboDetails.cardShadow
});

export const row = style({
  display: "flex",
  height: 10,
  appearance: "none",
  WebkitAppearance: "none",
  boxSizing: "border-box",
  textAlign: "inherit",
  minWidth: 0,
  minHeight: 0,
  margin: 0,
  border: 0,
  padding: 0,
  background: "transparent",
  font: "inherit",
  cursor: "pointer",
  transition: "height 0.15s, opacity 0.15s",
  selectors: {
    "&:hover": { height: 24 },
    "&:focus-visible": {
      height: 28,
      outline: `2px solid ${kboDetails.color.textDark}`,
      outlineOffset: -2,
      position: "relative",
      zIndex: 1,
      opacity: 1
    }
  },
  "@media": {
    "(min-width: 768px)": { height: 12 }
  }
});

globalStyle(`${row}:hover`, {
  "@media": {
    "(min-width: 768px)": { height: 28 }
  }
});

export const done = style({
  opacity: 0.35
});

export const expanded = style({
  height: 24,
  "@media": {
    "(min-width: 768px)": { height: 28 }
  }
});

export const bar = style({
  flex: 1,
  display: "flex",
  alignItems: "center",
  position: "relative"
});

export const tooltip = style({
  display: "none",
  position: "absolute",
  left: "50%",
  transform: "translateX(-50%)",
  fontSize: kboDetails.fontSize.xs,
  color: themeVars.semantic.color.surface.raised,
  textShadow: kboDetails.labelShadow,
  whiteSpace: "nowrap",
  pointerEvents: "none"
});

globalStyle(`${row}:hover ${tooltip}, ${row}:focus-visible ${tooltip}`, {
  display: "block"
});

globalStyle(`${expanded} ${tooltip}`, {
  display: "block"
});

globalStyle(`${done} ${tooltip}`, {
  textDecoration: "line-through"
});
