// Edge Function: storage-gateway
// بروكسي للخادم المحلي للقسم (ASU gateway) حتى لا يحتاج المتصفح للوصول
// إلى نطاق البوابة مباشرة. التوكن يُمرَّر من جلسة التطبيق ويُتحقق منه هنا.

import {
  verifySession,
  tokenFromRequest,
} from "../_shared/session.ts";

const GATEWAY = String(
  Deno.env.get("ASU_GATEWAY_URL") ||
    "https://asu-storage-gateway.horiafoad009.workers.dev"
).replace(/\/+$/, "");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-session-token, x-upload-url, x-upload-upsert",
};

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function forward(upstream: Response): Response {
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const token = tokenFromRequest(req);
    const claims = await verifySession(token);
    if (!claims) return json({ ok: false, error: "Unauthorized" }, 401);

    //مسار سريع: تمرير الملف الثنائي كما هو بدون Base64/JSON (أسرع وأخف للموبايل)
    const uploadUrl = req.headers.get("x-upload-url");
    if (req.method === "PUT" || uploadUrl) {
      if (!uploadUrl) {
        return json({ ok: false, error: "Missing x-upload-url" }, 400);
      }
      const bytes = new Uint8Array(await req.arrayBuffer());
      const putHeaders: Record<string, string> = {
        "content-type": req.headers.get("content-type") || "application/octet-stream",
        "x-session-token": token,
        "content-length": String(bytes.byteLength),
      };
      if (req.headers.get("x-upload-upsert") === "0") {
        putHeaders["if-none-match"] = "*";
      }
      const upstream = await fetch(uploadUrl, {
        method: "PUT",
        headers: putHeaders,
        body: bytes,
      });
      return forward(upstream);
    }

    if (req.method !== "POST") {
      return json({ ok: false, error: "Method not allowed" }, 405);
    }

    const body = (await req.json()) as Record<string, unknown>;
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "x-session-token": token,
    };

    if (body.action === "call") {
      const upstream = await fetch(`${GATEWAY}/v1`, {
        method: "POST",
        headers,
        body: JSON.stringify(body.payload || {}),
      });
      return forward(upstream);
    }

    if (body.action === "put") {
      const url = String(body.url || "");
      if (!url) return json({ ok: false, error: "Missing upload URL" }, 400);

      const binary = atob(String(body.bodyBase64 || ""));
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }

      const putHeaders: Record<string, string> = {
        "content-type": String(body.contentType || "application/octet-stream"),
        "x-session-token": token,
      };
      if (body.upsert === false) putHeaders["if-none-match"] = "*";

      const upstream = await fetch(url, {
        method: "PUT",
        headers: putHeaders,
        body: bytes,
      });
      return forward(upstream);
    }

    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (error) {
    console.error("storage-gateway error:", error);
    return json(
      { ok: false, error: String((error as Error)?.message || error) },
      500
    );
  }
});
