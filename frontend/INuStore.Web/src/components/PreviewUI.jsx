import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { cloneElement, useEffect, useId, useRef } from "react";

export function PageHeading({ title, description, action, children }) {
  return (
    <header className="page-heading">
      <div>
        {children}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}

export function Field({ id, label, hint, error, children }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = [hint && inputId + "-hint", error && inputId + "-error"]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      {cloneElement(children, {
        id: inputId,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {hint && (
        <p className="hint" id={inputId + "-hint"}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={inputId + "-error"} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Feedback({ type = "info", children }) {
  return (
    <p
      className={`feedback feedback--${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

export function ReadState({ state, onRetry, children }) {
  if (state === "loading") return <Feedback>Loading data…</Feedback>;
  if (state === "forbidden")
    return (
      <Feedback type="error">
        You do not have permission to access this data.
      </Feedback>
    );
  if (state === "read-error") {
    return (
      <div className="state-block">
        <Feedback type="error">Could not load demo data.</Feedback>
        <button onClick={onRetry}>Retry</button>
      </div>
    );
  }
  return children;
}

export function Dialog({
  title,
  onClose,
  pending = false,
  drawer = false,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    dialog.querySelector("[data-initial-focus]")?.focus();

    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={drawer ? "dialog drawer" : "dialog"}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <header className="dialog-header">
        <h2 id={titleId}>{title}</h2>
        {drawer && (
          <button
            type="button"
            aria-label="Close panel"
            onClick={onClose}
            disabled={pending}
          >
            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
          </button>
        )}
      </header>
      <div className="dialog-content">{children}</div>
    </dialog>
  );
}

export function Confirm({
  title,
  pending,
  error,
  onClose,
  onConfirm,
  confirmLabel = "Confirm",
  danger,
  children,
}) {
  return (
    <Dialog title={title} pending={pending} onClose={onClose}>
      <div className="form-stack">
        {children}
        {error && <Feedback type="error">{error}</Feedback>}
        <div className="actions">
          <button
            type="button"
            data-initial-focus
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </button>
          <button
            type="button"
            className={danger ? "danger" : "primary"}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? "Processing…" : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function TabBar({
  items,
  active,
  onChange,
  label,
  panelId,
  locked = false,
}) {
  function moveFocus(event, index) {
    if (locked) return;
    const positions = {
      ArrowRight: (index + 1) % items.length,
      ArrowLeft: (index + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    };
    const next = positions[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(items[next].id);
    document.getElementById(panelId + "-" + items[next].id)?.focus();
  }

  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map(({ id, name }, index) => (
        <button
          key={id}
          type="button"
          id={panelId + "-" + id}
          role="tab"
          aria-selected={id === active}
          aria-controls={panelId}
          tabIndex={id === active ? 0 : -1}
          disabled={locked && id !== active}
          onClick={() => onChange(id)}
          onKeyDown={(event) => moveFocus(event, index)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
