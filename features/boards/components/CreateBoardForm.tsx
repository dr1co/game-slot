"use client";

import { useActionState, useSyncExternalStore } from "react";
import { createBoardAction, type CreateState } from "../../../app/boards/new/actions";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "../rules";
import { CopyButton } from "./CopyButton";

const initialState: CreateState = { status: "idle" };

export function CreateBoardForm() {
  const [state, action, pending] = useActionState(createBoardAction, initialState);
  const origin = useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");

  if (state.status === "created") {
    const privatePath = `/manage/${state.publicId}/${state.managementToken}`;
    const privateUrl = origin + privatePath;
    return <section className="form-card success-card">
      <p className="eyebrow">? BOARD CREATED</p><h1>Your board is ready!</h1>
      <p>Save your private management link now. Anyone with this link can manage your picks. It cannot be recovered if lost.</p>
      <label htmlFor="private-link">Your private management link</label>
      <input id="private-link" readOnly value={privateUrl} onFocus={(event) => event.currentTarget.select()} />
      <CopyButton value={privateUrl} label="Copy private link" />
      <p className="help-text">Private pick management is coming in the next step. Keep this link safe for when it is available.</p>
      <a className="button button-primary" href={`/boards/${state.publicId}`}>Continue to your board <span aria-hidden="true">?</span></a>
    </section>;
  }

  return <form action={action} className="form-card">
    <div className="field"><label htmlFor="title">Board title</label><input id="title" name="title" defaultValue={DEFAULT_TITLE} maxLength={100} required /></div>
    <div className="field"><label htmlFor="description">Description <span className="optional">optional</span></label><textarea id="description" name="description" defaultValue={DEFAULT_DESCRIPTION} maxLength={280} rows={3} /></div>
    <div className="notice"><span aria-hidden="true">?</span><p>Your board has 12 slots and expires 12 months after creation. Anyone with the public link can see its contents, so avoid real names and sensitive information.</p></div>
    <p role="alert" className="form-error">{state.status === "error" ? state.message : ""}</p>
    <button type="submit" className="button button-primary" disabled={pending}>{pending ? "Creating your board..." : "Create my board"} <span aria-hidden="true">?</span></button>
  </form>;
}
