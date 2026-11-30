"use client";

import { useId, useState } from "react";
import { InfoIcon } from "@/components/pulse/icons";
import { DEFINITIONS, type DefinitionKey } from "@/lib/failures/format";
import f from "./failures.module.css";

/** A label with a "Definition" button that opens its one-line definition below. Not hover-only. */
export function LabelWithDefinition({ label, def, as = "span" }: { label: string; def: DefinitionKey; as?: "span" | "h2" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const Tag = as;
  return (
    <span className={f.defWrap}>
      <span className={f.defRow}>
        <Tag className={as === "h2" ? f.kpiLabel : undefined}>{label}</Tag>
        <button
          type="button"
          className={`pp-btn ${f.defBtn}`}
          aria-expanded={open}
          aria-controls={id}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          }}
        >
          <InfoIcon className={f.icon14} />
          <span className="pp-sr-only">{`Definition of ${label}`}</span>
          <span aria-hidden="true">Definition</span>
        </button>
      </span>
      <span id={id} hidden={!open} className={f.defText}>
        {DEFINITIONS[def]}
      </span>
    </span>
  );
}

/** Column heading with a definition button. The text shows in the table's shared definition line. */
export function ColumnHead({
  label,
  def,
  active,
  onToggle,
  align = "left",
  className,
}: {
  label: string;
  def: DefinitionKey;
  active: boolean;
  onToggle: (d: DefinitionKey) => void;
  align?: "left" | "right";
  className?: string;
}) {
  return (
    <th scope="col" className={className} style={{ textAlign: align }}>
      <span className={f.thInner} style={{ justifyContent: align === "right" ? "flex-end" : "flex-start" }}>
        {label}
        <button type="button" className={`pp-btn ${f.thDefBtn}`} aria-pressed={active} onClick={() => onToggle(def)}>
          <InfoIcon className={f.icon14} />
          <span className="pp-sr-only">{`Definition of ${label}`}</span>
        </button>
      </span>
    </th>
  );
}

/** Shared line above a table that shows the definition of the column picked. */
export function DefinitionLine({ def, label, onClose }: { def: DefinitionKey | null; label: string; onClose: () => void }) {
  return (
    <div aria-live="polite">
      {def && (
        <p className={f.defLine}>
          <strong>{label}:</strong> {DEFINITIONS[def]}
          <button type="button" className={`pp-btn ${f.linkBtn}`} onClick={onClose}>
            Close definition
          </button>
        </p>
      )}
    </div>
  );
}
