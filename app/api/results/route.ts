import observations from "@/experiments/results/observations.json";
import summary from "@/experiments/results/results.json";
export function GET(req: Request) {
  const csv = new URL(req.url).searchParams.get("type") === "csv";
  const data = csv
    ? [Object.keys(observations[0]), ...observations.map(Object.values)]
        .map((a) => a.join(","))
        .join("\n") + "\n"
    : JSON.stringify({ ...summary, observations }, null, 2);
  return new Response(data, {
    headers: {
      "Content-Type": csv ? "text/csv" : "application/json",
      "Content-Disposition":
        "attachment; filename=loopdeposit." + (csv ? "csv" : "json"),
    },
  });
}
