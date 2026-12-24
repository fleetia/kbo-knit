import { primitiveTokens } from "@fleetia/lagrange/theme";
import { globalStyle, style } from "@vanilla-extract/css";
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

export const gauge = style({
  display: "grid",
  gridTemplateColumns: "repeat(3, max-content)",
  alignItems: "center",
  gap: primitiveTokens.space.sm,
  marginTop: primitiveTokens.space.sm
});

export const gaugeDetail = style({
  gridColumn: "1 / -1",
  margin: 0
});

globalStyle(`${gaugeDetail} p`, { margin: 0 });
