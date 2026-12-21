import { themeVars } from "@fleetia/lagrange/theme";
import { style } from "@vanilla-extract/css";

export const monthNav = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0.4rem",
  marginBottom: "0.6rem"
});

export const monthHeading = style({
  borderTop: `1px solid ${themeVars.semantic.color.border.subtle}`,
  color: themeVars.semantic.color.content.secondary,
  fontFamily: themeVars.semantic.typography.family.ui,
  fontSize: "inherit",
  margin: 0,
  padding: "0.4rem"
});
