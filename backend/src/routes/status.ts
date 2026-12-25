import { Router } from "express";
import { randomUUID } from "node:crypto";

const router = Router();

const bootId = randomUUID();

router.get("/", (_req, res) => {
  res.status(200).json({
    bootId
  });
});

export default router;