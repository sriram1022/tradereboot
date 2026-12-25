import type {
  RecognisedLabel,
  MasterField
} from "../types/pdf.types";

interface Props {

  labels: RecognisedLabel[];

  fields: MasterField[];

  onChange: (
    id: string,
    fieldKey: string
  ) => void;

  onRemove: (
    id: string
  ) => void;
}

export default function PdfRecognitionTable({
  labels,
  fields,
  onChange,
  onRemove
}: Props) {

  

  const availableFields = fields.filter(
    (field) =>
      field.scope !== "Template" ||
      field.fieldKey === "discountPct"
  );

  

  return (

    <div className="recognition-table-wrapper">

      <table className="recognition-table">

        <thead>

          <tr>
            <th>Source label</th>
            <th>Page</th>
            <th>X</th>
            <th>Y</th>
            <th>OCR Confidence</th>
            <th>Mapped field</th>
            <th>Status</th>
            <th>Action</th>
          </tr>

        </thead>

        <tbody>

          {labels.map((label) => (

            <tr key={label.id}>

              <td>{label.text}</td>

              <td>{label.page}</td>

              <td>{label.x.toFixed(1)}</td>

              <td>{label.y.toFixed(1)}</td>

              <td>
  {label.confidence !== undefined
    ? `${label.confidence.toFixed(1)}%`
    : "Digital text"}
</td>

              <td>

                <select

                  value={label.fieldKey ?? ""}

                  onChange={(event) =>
                    onChange(
                      label.id,
                      event.target.value
                    )
                  }
                >

                  <option value="">
                    Select field
                  </option>

                  {availableFields.map(
                    (field) => (

                      <option
                        key={field.fieldKey}
                        value={field.fieldKey}
                      >
                        {field.fieldKey}
                      </option>

                    )
                  )}

                </select>

              </td>

              <td>

                <span
                  className={
                    label.status === "review"
                      ? "recognition-warning"
                      : "recognition-success"
                  }
                >

                  {label.status === "matched"
                    ? "Auto matched"
                    : label.status === "manual"
                      ? "Manually confirmed"
                      : "Needs review"}

                </span>

              </td>

              <td>

                <button
                  type="button"

                  onClick={() =>
                    onRemove(label.id)
                  }
                >
                  Ignore
                </button>

              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}