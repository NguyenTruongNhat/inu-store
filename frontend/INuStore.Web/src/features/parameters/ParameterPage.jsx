import { useState } from "react";
import { useOutletContext } from "react-router";
import {
  Dialog,
  Feedback,
  Field,
  PageHeading,
  ReadState,
} from "../../components/PreviewUI.jsx";
import { waitForPreview } from "../../layout/demoData.js";

export default function ParameterPage() {
  const {
    account,
    scenario,
    retryRead,
    takeWriteFailure,
    parameters,
    setParameters,
    report,
  } = useOutletContext();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [panel, setPanel] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const state = account.role === "Admin" ? scenario : "forbidden";
  const prefix = "/api/v1/ApplicationParameter/";

  async function lookup(event) {
    event.preventDefault();
    if (lookingUp) return;
    const key = query.trim();
    if (!key) {
      setLookupError("Enter a parameter key.");
      return;
    }
    setLookupError("");
    setLookingUp(true);
    setResult(null);
    setNotice("");
    await waitForPreview();
    setLookingUp(false);
    const route = prefix + "GetByKey?key=" + encodeURIComponent(key);
    if (state === "empty" || !Object.hasOwn(parameters, key)) {
      const message = "No parameter was found for “" + key + "”.";
      setLookupError(message);
      report("GET", route, 404, message);
      return;
    }
    setResult(key);
    report("GET", route, 200, { key, value: parameters[key] });
  }

  function openPanel(key) {
    setError("");
    setPanel({
      editing: key !== undefined,
      key: key ?? "",
      value: key === undefined ? "" : parameters[key],
    });
  }

  async function save(event) {
    event.preventDefault();
    if (pending) return;
    const { editing, value } = panel;
    const key = panel.key.trim();
    if (!key) {
      setError("Enter a key before saving.");
      return;
    }
    setError("");
    setPending(true);
    const method = editing ? "PUT" : "POST";
    const route = prefix + (editing ? "Update" : "Create");
    await waitForPreview();
    setPending(false);
    const duplicate = !editing && Object.hasOwn(parameters, key);
    if (duplicate || takeWriteFailure()) {
      const message = duplicate
        ? "This key already exists."
        : "The simulated parameter save failed.";
      setError(message);
      report(method, route, duplicate ? 409 : 500, message);
      return;
    }
    setParameters((current) => ({ ...current, [key]: value }));
    setResult(key);
    setQuery(key);
    setNotice("Saved parameter " + key + ".");
    setLookupError("");
    report(method, route, 200, null);
    setPanel(null);
  }

  return (
    <>
      <PageHeading
        title="Application Parameters"
        description="Find and edit configuration values by key."
        action={
          state !== "forbidden" && (
            <button className="primary" onClick={() => openPanel()}>
              Create parameter
            </button>
          )
        }
      />
      {notice && <Feedback type="success">{notice}</Feedback>}
      <section className="surface section-pad form-stack">
        <ReadState state={state} onRetry={retryRead}>
          <form className="filter-bar" onSubmit={lookup}>
            <Field
              label="Search by key"
              hint="For example: Store.DisplayName, Store.WelcomeMessage, or Store.FooterNote."
            >
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                required
                maxLength={256}
                disabled={lookingUp}
              />
            </Field>
            <button type="submit" className="primary" disabled={lookingUp}>
              {lookingUp ? "Searching…" : "Search"}
            </button>
          </form>
          {lookupError && <Feedback type="error">{lookupError}</Feedback>}
          {result && state !== "empty" && (
            <article className="parameter-result">
              <div className="section-heading">
                <h2>
                  <code>{result}</code>
                </h2>
                <button type="button" onClick={() => openPanel(result)}>
                  Edit
                </button>
              </div>
              <p className="hint">Value</p>
              {parameters[result] === "" ? (
                <p className="empty-value">Empty value</p>
              ) : (
                <pre className="parameter-value">{parameters[result]}</pre>
              )}
            </article>
          )}
        </ReadState>
      </section>
      {panel && (
        <Dialog
          title={panel.editing ? "Edit parameter" : "Create parameter"}
          drawer
          pending={pending}
          onClose={() => setPanel(null)}
        >
          <form className="form-stack" onSubmit={save}>
            <Field label="Key">
              <input
                value={panel.key}
                onChange={(event) =>
                  setPanel({ ...panel, key: event.target.value })
                }
                maxLength={256}
                required
                readOnly={panel.editing}
                disabled={pending}
              />
            </Field>
            <Field
              label="Value"
              hint="You can leave this empty. Spaces and line breaks are preserved."
            >
              <textarea
                value={panel.value}
                onChange={(event) =>
                  setPanel({ ...panel, value: event.target.value })
                }
                rows={8}
                disabled={pending}
              />
            </Field>
            {error && <Feedback type="error">{error}</Feedback>}
            <div className="actions">
              <button
                type="button"
                onClick={() => setPanel(null)}
                disabled={pending}
              >
                Cancel
              </button>
              <button className="primary" type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
