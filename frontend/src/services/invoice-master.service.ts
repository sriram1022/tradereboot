import api from "./api";

import type {
  InvoiceMasterOptions
} from "../types/invoice.types";

interface NamedMaster {
  id: string;
  name: string;
}

interface ItemMaster extends NamedMaster {
  unitRateUSD: number;
  pricingUnit: "unit" | "MT";
}


interface BankMaster {
  id: string;
  name: string;
  last4?: string;
  accountNumber?: string;
  accountNo?: string;
}

export async function fetchInvoiceMasters():
  Promise<InvoiceMasterOptions> {

  const [
    countriesResponse,
    portsResponse,
    banksResponse,
    itemsResponse
  ] = await Promise.all([

    api.get<NamedMaster[]>(
      "/masters/countries"
    ),

    api.get<NamedMaster[]>(
      "/masters/ports"
    ),

    api.get<BankMaster[]>(
      "/masters/banks"
    ),

    api.get<ItemMaster[]>(
      "/masters/items"
    )
  ]);

  return {

    countries:
      countriesResponse.data.map(
        (country) => ({
          id: country.id,
          label: country.name
        })
      ),

    ports:
      portsResponse.data.map(
        (port) => ({
          id: port.id,
          label: port.name
        })
      ),

    banks:
      banksResponse.data.map(
        (bank) => {

          const account =
            bank.last4 ??
            bank.accountNumber ??
            bank.accountNo;

          return {
            id: bank.id,

            label: account
              ? `${bank.name} — ${account} (${bank.id})`
              : `${bank.name} (${bank.id})`
          };
        }
      ),

    items:
  itemsResponse.data.map(
    (item) => ({
      id: item.id,
      label: item.name,
      pricingUnit: item.pricingUnit
    })
  )
  };
}