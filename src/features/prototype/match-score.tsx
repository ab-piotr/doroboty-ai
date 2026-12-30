export function MatchScore({ score }: { score: number }) {
  const band = score >= 80 ? "green" : score >= 60 ? "yellow" : score >= 40 ? "orange" : "red";
  const step = score >= 90 ? "high" : score >= 80 ? "mid" : "low";
  return (
    <span className="match-score" data-score-band={band} data-score-step={step}>
      Match Score: {score}%
    </span>
  );
}
