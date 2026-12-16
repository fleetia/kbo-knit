import { kboDetails, themeVars } from "./lagrange.css";
import { style } from "@vanilla-extract/css";

export const legend = style({
  display: "flex",
  gap: "0.8rem",
  marginTop: "0.6rem",
  flexWrap: "wrap"
});

export const legendItem = style({
  display: "flex",
  alignItems: "center",
  gap: "0.3rem",
  fontSize: kboDetails.fontSize.sm,
  color: themeVars.semantic.color.content.secondary,
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize.md }
  }
});

export const swatch = style({
  width: 12,
  height: 12,
  borderRadius: 3,
  border: kboDetails.softRule,
  "@media": {
    "(min-width: 768px)": { width: 16, height: 16 }
  }
});
