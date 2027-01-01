import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";
import { vars } from "../../styles/theme.css";
import { fieldFrame } from "../../styles/frame.css";

export const group = style([
  fieldFrame,
  {
    position: "relative",
    borderRadius: vars.radius.lg,
    padding: "1rem",
    "@media": { "(min-width: 768px)": { padding: "1.2rem 1.5rem" } }
  }
]);

export const row = style({
  display: "flex",
  alignItems: "center",
  gap: "0.5rem",
  selectors: {
    "& + &": { marginTop: "0.5rem" }
  }
});

export const countInput = style({
  width: "3.5rem",
  textAlign: "center"
});

export const modes = style({
  marginTop: themeVars.semantic.space.md,
  minWidth: 0
});
export const choiceTitle = style({
  display: "inline-flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  columnGap: themeVars.semantic.space.md
});
export const total = style({
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
  color: themeVars.semantic.color.content.primary
});
