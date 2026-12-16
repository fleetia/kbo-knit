import { kboDetails } from "../../styles/lagrange.css";
import { style } from "@vanilla-extract/css";
import { fieldFrame } from "../../styles/frame.css";

export const group = style([
  fieldFrame,
  {
    display: "flex",
    flexDirection: "column",
    borderRadius: kboDetails.radius.lg,
    padding: "1rem",
    "@media": { "(min-width: 768px)": { padding: "1.2rem 1.5rem" } }
  }
]);

export const filters = style({
  display: "flex",
  gap: "0.4rem",
  marginTop: "auto",
  marginBottom: "auto"
});

export const btn = style({
  flex: 1,
  "@media": {
    "(min-width: 768px)": { flex: "none" }
  }
});
