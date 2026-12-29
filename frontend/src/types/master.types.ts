export interface Country {
  id: string;
  name: string;
}

export interface Port {
  id: string;
  name: string;
  countryId: string;
}

export interface Bank {
  id: string;
  name: string;
  last4: string;
}

export interface Item {
  id: string;
  name: string;
  unitRateUSD: number;
  pricingUnit: "unit" | "MT";
}

export interface Pricing {
  id: string;
  name: string;
}

export interface FieldDefinition {
  fieldKey: string;
  scope: string;
  control: string;
  sourceTable: string | null;
  behaviour: string;
}

export interface FieldAlias {
  label: string;
  fieldKey: string | null;
  action: "bind" | "review";
}

export interface MasterData {
  countries: Country[];
  ports: Port[];
  banks: Bank[];
  items: Item[];
  pricing: Pricing[];
  fields: FieldDefinition[];
  aliases: FieldAlias[];
}