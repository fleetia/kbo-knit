import { kboDetails, themeVars } from "../../styles/lagrange.css";
import { style } from "@vanilla-extract/css";

export const container = style({
  display: "grid",
  gap: "0.6rem",
  paddingBottom: "1rem",
  borderBottom: `1px solid ${kboDetails.color.border}`
});
export const heading = style({ fontSize: kboDetails.fontSize.xl });
export const status = style({
  color: kboDetails.color.textMuted,
  lineHeight: 1.6
});
export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "1rem",
  alignItems: "center"
});
export const action = style({
  color: themeVars.semantic.color.content.primary,
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
  cursor: "pointer",
  ":focus-visible": { outline: "2px solid currentColor", outlineOffset: 4 }
});
