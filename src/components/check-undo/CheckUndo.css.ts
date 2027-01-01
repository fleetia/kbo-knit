import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";

export const slot = style({
  display: "grid",
  gridTemplateAreas: '"notice"'
});

export const strip = style({
  gridArea: "notice",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.5rem",
  minHeight: themeVars.semantic.dimension.control,
  color: themeVars.semantic.color.content.primary,
  background: themeVars.semantic.color.surface.raised,
  borderBottom: `1px solid ${themeVars.semantic.color.border.subtle}`
});

// The widest example and action reserve room even when no notice is shown.
// Nothing overlays the pattern rows (including between the two mobile taps).
export const measure = style({
  visibility: "hidden",
  pointerEvents: "none"
});

export const inactive = style({
  gridArea: "notice",
  pointerEvents: "none"
});
