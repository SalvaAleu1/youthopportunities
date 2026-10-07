import handler from "./canva-export.mjs";

export default async (req) => {
  const synthetic = new Request(req.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ design_id: "DAHXT9DyKtU", opportunity_id: "158" })
  });
  return handler(synthetic);
};

export const config = { path: "/api/run-mo-ibrahim-export" };
