import { useEffect, useState } from "react";
import { getServerStatus } from "../services/api";
import MasterDataPage from "./MasterDataPage";
import TemplatesPage from "./TemplatesPage";
import InvoiceTestPage from "./InvoiceTestPage";
import DynamicInvoicePage
  from "./DynamicInvoicePage";
import type {
  PublishedTemplate
} from "../types/template.types";
import PdfTemplatePage from "./PdfTemplatePage";



export default function Dashboard() {
  const [bootId, setBootId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [
  activeTemplate,
  setActiveTemplate
] = useState<PublishedTemplate | null>(
  null
);

 function openInvoice(
  template: PublishedTemplate
) {
  setActiveTemplate(template);
}

function closeInvoice() {
  setActiveTemplate(null);
}

  const checkServer = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getServerStatus();

      setBootId(response.bootId);
    } catch {
      setError("Unable to connect to backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void checkServer();
  }, []);

  return (
    <div className="dashboard">
      <header className="header">
        <h1>TradeReboot</h1>
        <p>Dynamic Invoice Template Builder</p>
      </header>

      <main className="main-content">
        <section className="status-card">
          <h2>System Status</h2>

          {loading ? (
            <p>Connecting to backend...</p>
          ) : error ? (
            <p className="error">{error}</p>
          ) : (
            <>
              <p className="success">
                Backend connected successfully
              </p>

              <p>Backend Boot ID:</p>
              <code>{bootId}</code>
            </>
          )}

          <button onClick={checkServer}>
            Check Connection
          </button>
        </section>

     {activeTemplate ? (

  <DynamicInvoicePage
    key={activeTemplate.id}
    template={activeTemplate}
    onBack={closeInvoice}
  />

) : (

  <>

    <PdfTemplatePage
      onOpenInvoice={openInvoice}
    />

    <TemplatesPage
      onOpenInvoice={openInvoice}
    />

    <details>

      <summary>
        Master Data
      </summary>

      <MasterDataPage />

    </details>

    <details>

      <summary>
        Developer — Invoice API Test
      </summary>

      <InvoiceTestPage />

    </details>

  </>

)}
      </main>

      <footer>
        Page Load ID: {performance.timeOrigin}
      </footer>
    </div>
  );
}