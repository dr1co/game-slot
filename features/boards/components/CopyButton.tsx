"use client";

import { useState } from "react";

export function CopyButton({ value, label = "Copy invite link" }: { value: string; label?: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Link copied. Let the picks begin!");
    } catch {
      setMessage("Couldn't copy the link. Please copy it manually.");
    }
  }
  return <div className="copy-control"><button type="button" className="button button-secondary" onClick={copy}>{label} <span aria-hidden="true">&#8599;</span></button><span role="status" className="copy-message">{message}</span></div>;
}
