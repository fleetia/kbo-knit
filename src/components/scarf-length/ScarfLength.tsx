import type { estimateScarfLength } from "../../utils/scarfLength";

export type LengthEstimate = ReturnType<typeof estimateScarfLength>;

export function ScarfLength({ estimate }: { estimate?: LengthEstimate }) {
  if (!estimate) return null;
  return (
    <p>
      지금까지 약 {estimate.knittedCm} cm · 현재 패턴 전체 약{" "}
      {estimate.patternCm} cm
    </p>
  );
}
