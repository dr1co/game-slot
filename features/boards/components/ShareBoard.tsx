"use client";

import { useState } from "react";

export function ShareBoard() {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("Link copied. Let the picks begin!");
    } catch {
      setStatus("Couldn't copy the link. Copy it from your address bar.");
    }
  }
  return <div className="share-control"><button className="button button-secondary" type="button" onClick={copy}>Copy invite link <span aria-hidden="true">&#8599;</span></button><span role="status">{status}</span></div>;
}
