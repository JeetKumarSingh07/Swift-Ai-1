import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/fast/ping", (_req, res) => {
  // Keep this endpoint tiny so clients can check responsiveness quickly.
  res.setHeader("Cache-Control", "public, max-age=5, stale-while-revalidate=30");
  res.json({ ok: true, ts: Date.now() });
});

router.get("/fast/bootstrap", (_req, res) => {
  // Cache short-lived app bootstrap data to reduce startup round trips.
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  res.json({
    app: "Swift-AI-Engine",
    status: "ready",
    apiVersion: "v1",
    endpoints: {
      health: "/api/healthz",
      fastPing: "/api/fast/ping",
      aiGenerate: "/api/ai/generate",
    },
  });
});

export default router;
