import { useEffect, useState } from "react";

import MasterDropdown from
  "../components/MasterDropdown";

import { fetchMasterData } from
  "../services/master.service";

import type { MasterData } from
  "../types/master.types";

export default function MasterDataPage() {
  const [masters, setMasters] =
    useState<MasterData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [destinationCountryId, setCountry] =
    useState("");

  const [loadingPortId, setLoadingPort] =
    useState("");

  const [dischargePortId, setDischargePort] =
    useState("");

  const [bankId, setBank] = useState("");
  const [itemId, setItem] = useState("");

  useEffect(() => {
    fetchMasterData()
      .then(setMasters)
      .catch(() => {
        setError("Unable to load master data");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <p>Loading master data...</p>;
  }

  if (error || !masters) {
    return <p className="error">{error}</p>;
  }

  const countryOptions = masters.countries.map(
    (country) => ({
      value: country.id,
      label: country.name
    })
  );

  const portOptions = masters.ports.map(
    (port) => {
      const country = masters.countries.find(
        (c) => c.id === port.countryId
      );

      return {
        value: port.id,
        label: `${port.name}, ${
          country?.name ?? port.countryId
        }`
      };
    }
  );

  const bankOptions = masters.banks.map(
    (bank) => ({
      value: bank.id,
      label: `${bank.name} / ${bank.last4}`
    })
  );

  const itemOptions = masters.items.map(
    (item) => ({
      value: item.id,
      label: item.name
    })
  );

  const selectedItem = masters.items.find(
    (item) => item.id === itemId
  );

  return (
    <section className="master-panel">
      <h2>Master Data Integration</h2>

      <p className="success">
        Master data loaded successfully
      </p>

      <div className="master-stats">
        {Object.entries(masters).map(
          ([name, records]) => (
            <div
              className="master-stat"
              key={name}
            >
              <strong>{records.length}</strong>
              <span>{name}</span>
            </div>
          )
        )}
      </div>

      <h3>Test Invoice Dropdowns</h3>

      <div className="master-grid">
        <MasterDropdown
          label="Destination Country"
          value={destinationCountryId}
          options={countryOptions}
          onChange={setCountry}
        />

        <MasterDropdown
          label="Port of Loading"
          value={loadingPortId}
          options={portOptions}
          onChange={setLoadingPort}
        />

        <MasterDropdown
          label="Port of Discharge"
          value={dischargePortId}
          options={portOptions}
          onChange={setDischargePort}
        />

        <MasterDropdown
          label="Bank Name"
          value={bankId}
          options={bankOptions}
          onChange={setBank}
        />

        <MasterDropdown
          label="Description of Goods"
          value={itemId}
          options={itemOptions}
          onChange={setItem}
        />

        <label className="master-field">
          <span>Unit Rate (USD)</span>
          <input
            readOnly
            value={
              selectedItem
                ? selectedItem.unitRateUSD.toFixed(2)
                : ""
            }
          />
        </label>
      </div>

      <h3>Selected Master IDs</h3>

      <pre className="json-preview">
        {JSON.stringify(
          {
            destinationCountryId,
            loadingPortId,
            dischargePortId,
            bankId,
            itemId
          },
          null,
          2
        )}
      </pre>
    </section>
  );
}