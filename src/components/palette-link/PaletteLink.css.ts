import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";
export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: themeVars.semantic.space.xs
});
export const feedback = style({
  color: themeVars.semantic.color.content.secondary
});
export const panel = style({
  display: "grid",
  gap: themeVars.semantic.space.md
});
export const choices = style({
  display: "flex",
  flexWrap: "wrap",
  gap: themeVars.semantic.space.sm
});
