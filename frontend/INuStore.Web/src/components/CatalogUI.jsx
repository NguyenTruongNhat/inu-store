import { useState } from "react";
import { Dialog, Feedback, Field } from "./PreviewUI.jsx";

export function CatalogTable({ entries, onSelect }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Name</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className="id-cell">{entry.id}</td>
              <td>
                <button
                  type="button"
                  className="table-button"
                  onClick={() => onSelect(entry)}
                >
                  {entry.name}
                </button>
              </td>
              <td>{entry.description || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CatalogEditor({
  title,
  initial,
  onClose,
  onSave,
  pending,
  error,
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [nameError, setNameError] = useState("");

  return (
    <Dialog title={title} drawer onClose={onClose} pending={pending}>
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            setNameError("Enter a name before saving.");
            return;
          }
          onSave({ name: name.trim(), description });
        }}
      >
        <Field label="Name" error={nameError}>
          <input
            data-initial-focus
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameError("");
            }}
            maxLength={256}
            required
            disabled={pending}
          />
        </Field>
        <Field label="Description">
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={5}
            disabled={pending}
          />
        </Field>
        {error && <Feedback type="error">{error}</Feedback>}
        <div className="actions">
          <button type="button" onClick={onClose} disabled={pending}>
            Cancel
          </button>
          <button className="primary" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function CatalogDetails({ entry }) {
  return (
    <dl className="details-list">
      <div>
        <dt>ID</dt>
        <dd>{entry.id}</dd>
      </div>
      <div>
        <dt>Name</dt>
        <dd>{entry.name}</dd>
      </div>
      <div>
        <dt>Description</dt>
        <dd>{entry.description || "No description"}</dd>
      </div>
    </dl>
  );
}
