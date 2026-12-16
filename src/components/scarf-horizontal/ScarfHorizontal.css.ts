import { kboDetails } from "../../styles/lagrange.css";
import { style } from "@vanilla-extract/css";
import { frame } from "../../styles/frame.css";

export const container = style([
  frame,
  {
    borderRadius: kboDetails.radius.lg,
    padding: "1rem"
  }
]);

export const scarf = style({
  display: "flex",
  height: 48,
  borderRadius: kboDetails.radius.md,
  overflow: "hidden",
  boxShadow: kboDetails.cardShadow,
  width: "100%"
});

export const col = style({
  flex: 1,
  minWidth: 0
});

export const empty = style({
  background: kboDetails.color.border,
  opacity: 0.3
});
