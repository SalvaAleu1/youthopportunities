import { getStore } from "@netlify/blobs";

export default async (req) => {
  const url = new URL(req.url);
  const key = url.pathname.split("/").pop();
  if (!key || !/^[a-zA-Z0-9_-]+\.png$/.test(key)) return new Response("Not found", { status: 404 });

  const store = getStore("youth-opportunities-graphics");
  const image = await store.get(key, { type: "arrayBuffer" });
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
};

export const config = { path: "/graphics/:file" };
