import api from "./api";

import type {
  MasterData,
  Country,
  Port,
  Bank,
  Item
} from "../types/master.types";

export async function fetchMasterData() {
  const response = await api.get<MasterData>(
    "/masters"
  );

  return response.data;
}

export async function fetchCountries() {
  const response = await api.get<Country[]>(
    "/masters/countries"
  );

  return response.data;
}

export async function fetchPorts() {
  const response = await api.get<Port[]>(
    "/masters/ports"
  );

  return response.data;
}

export async function fetchBanks() {
  const response = await api.get<Bank[]>(
    "/masters/banks"
  );

  return response.data;
}

export async function fetchItems() {
  const response = await api.get<Item[]>(
    "/masters/items"
  );

  return response.data;
}