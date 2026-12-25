import { Router } from "express";

import {
  getAllMasterData,
  getCountries,
  getPorts,
  getBanks,
  getItems,
  getPricing,
  getFields,
  getAliases,
  getItemById
} from "../services/master.service";

import { matchLabel } from "../services/alias.service";



const router = Router();

router.post("/match-label", (req, res) => {
  const { label } = req.body ?? {};

  if (
    typeof label !== "string" ||
    !label.trim() ||
    label.length > 500
  ) {
    res.status(400).json({
      message: "A valid label is required"
    });
    return;
  }

  res.status(200).json(matchLabel(label));
});

router.get("/", (_req, res) => {
  res.status(200).json(getAllMasterData());
});

router.get("/countries", (_req, res) => {
  res.status(200).json(getCountries());
});

router.get("/ports", (_req, res) => {
  res.status(200).json(getPorts());
});

router.get("/banks", (_req, res) => {
  res.status(200).json(getBanks());
});

router.get("/items", (_req, res) => {
  res.status(200).json(getItems());
});

router.get("/items/:id", (req, res) => {
  const item = getItemById(req.params.id);

  if (!item) {
    res.status(404).json({
      message: "Item not found"
    });
    return;
  }

  res.status(200).json(item);
});

router.get("/pricing", (_req, res) => {
  res.status(200).json(getPricing());
});

router.get("/fields", (_req, res) => {
  res.status(200).json(getFields());
});

router.get("/aliases", (_req, res) => {
  res.status(200).json(getAliases());
});

export default router;