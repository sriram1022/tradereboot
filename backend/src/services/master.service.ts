import { masterDb } from "../database";

import type {
  Country,
  Port,
  Bank,
  Item,
  Pricing,
  FieldDefinition,
  FieldAlias,
  MasterData
} from "../types/master.types";

export function getCountries(): Country[] {
  return masterDb
    .prepare("SELECT * FROM countries ORDER BY id")
    .all() as Country[];
}

export function getPorts(): Port[] {
  return masterDb
    .prepare("SELECT * FROM ports ORDER BY id")
    .all() as Port[];
}

export function getBanks(): Bank[] {
  return masterDb
    .prepare("SELECT * FROM banks ORDER BY id")
    .all() as Bank[];
}

export function getItems(): (Item & {
  pricingUnit: "unit" | "MT";
})[] {
  const items = masterDb
    .prepare("SELECT * FROM items ORDER BY id")
    .all() as Item[];

  return items.map((item) => ({
    ...item,
    pricingUnit: getItemPricingUnit(item.id)
  }));
}
export function getPricing(): Pricing[] {
  return masterDb
    .prepare("SELECT * FROM pricing ORDER BY id")
    .all() as Pricing[];
}

export function getFields(): FieldDefinition[] {
  return masterDb
    .prepare("SELECT * FROM fields")
    .all() as FieldDefinition[];
}

export function getAliases(): FieldAlias[] {
  return masterDb
    .prepare("SELECT * FROM aliases")
    .all() as FieldAlias[];
}

export function getCountryById(
  id: string
): Country | undefined {
  return masterDb
    .prepare("SELECT * FROM countries WHERE id = ?")
    .get(id) as Country | undefined;
}

export function getPortById(
  id: string
): Port | undefined {
  return masterDb
    .prepare("SELECT * FROM ports WHERE id = ?")
    .get(id) as Port | undefined;
}

export function getBankById(
  id: string
): Bank | undefined {
  return masterDb
    .prepare("SELECT * FROM banks WHERE id = ?")
    .get(id) as Bank | undefined;
}

export function getItemById(
  id: string
): Item | undefined {
  return masterDb
    .prepare("SELECT * FROM items WHERE id = ?")
    .get(id) as Item | undefined;
}

export function getPricingById(
  id: string
): Pricing | undefined {
  return masterDb
    .prepare("SELECT * FROM pricing WHERE id = ?")
    .get(id) as Pricing | undefined;
}

export function getAllMasterData(): MasterData {
  return {
    countries: getCountries(),
    ports: getPorts(),
    banks: getBanks(),
    items: getItems(),
    pricing: getPricing(),
    fields: getFields(),
    aliases: getAliases()
  };
}

export function getItemPricingUnit(
  itemId: string
): "unit" | "MT" {
  return itemId === "I13" ||
         itemId === "I14"
    ? "MT"
    : "unit";
}