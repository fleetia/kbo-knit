import { kboDetails } from "../../styles/lagrange.css";
import { style } from "@vanilla-extract/css";
import { fieldFrame } from "../../styles/frame.css";

export const group = style([
  fieldFrame,
  {
    borderRadius: kboDetails.radius.lg,
    padding: "1rem",
    "@media": { "(min-width: 768px)": { padding: "1.2rem 1.5rem" } }
  }
]);
