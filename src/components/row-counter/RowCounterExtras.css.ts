import { themeVars } from "@fleetia/lagrange/theme";
import { style } from "@vanilla-extract/css";

export const yarnHint = style({
  display: "grid",
  gap: "0.25rem",
  justifyItems: "center",
  textAlign: "center",
  color: themeVars.semantic.color.content.secondary
});
export const nextYarn = style({
  display: "inline-flex",
  flexWrap: "wrap",
  gap: "0.35em",
  alignItems: "center",
  justifyContent: "center",
  color: themeVars.semantic.color.content.primary
});
export const nextSwatch = style({
  inlineSize: "1em",
  blockSize: "1em",
  border: `1px solid ${themeVars.semantic.color.border.strong}`
});
