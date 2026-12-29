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
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">TR</div>
          <div>
            <h1>TradeReboot</h1>
            <p>Invoice workspace</p>
          </div>
        </div>

        <div className="header-status">
          <span
            className={loading ? "status-dot status-dot-loading" : error ? "status-dot status-dot-error" : "status-dot status-dot-online"}
            aria-hidden="true"
          />
          <span>
            {loading ? "Connecting" : error ? "Offline" : "Connected"}
          </span>
          <button
            type="button"
            className="refresh-status"
            onClick={checkServer}
            aria-label="Check backend connection"
            title="Check connection"
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="main-content">
     {activeTemplate ? (
        <DynamicInvoicePage
          key={activeTemplate.id}
          template={activeTemplate}
          onBack={closeInvoice}
        />
      ) : (
        <>
          <div className="workspace-heading">
            <div>
              <span className="eyebrow">Workspace</span>
              <h2>Invoice templates</h2>
              <p>Create a template from a PDF or choose a published template to begin.</p>
            </div>

            <div className="system-detail" aria-live="polite">
              {loading ? (
                <span>Checking backend...</span>
              ) : error ? (
                <span className="error">{error}</span>
              ) : (
                <>
                  <span className="success">Backend ready</span>
                  <code title={bootId}>Boot: {bootId.slice(0, 8)}</code>
                </>
              )}
            </div>
          </div>

          <PdfTemplatePage onOpenInvoice={openInvoice} />

          <TemplatesPage onOpenInvoice={openInvoice} />

          <details className="utility-details">
            <summary>
              <span>Master data</span>
              <small>View countries, ports, banks and items</small>
            </summary>
            <MasterDataPage />
          </details>

          <details className="utility-details developer-details">
            <summary>
              <span>Developer tools</span>
              <small>Invoice API test</small>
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