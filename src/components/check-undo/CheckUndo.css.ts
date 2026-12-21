import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";

export const strip = style({
  position: "sticky",
  top: 0,
  zIndex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.5rem",
  minHeight: themeVars.semantic.dimension.control,
  color: themeVars.semantic.color.content.primary,
  background: themeVars.semantic.color.surface.raised,
  borderBottom: `1px solid ${themeVars.semantic.color.border.subtle}`
});
