"use client";

import { useActionState } from "react";
import { removePickAction, type RemoveState } from "../../../app/manage/[publicId]/actions";

const initialState: RemoveState = { status: "idle", message: "" };

export function RemovePickForm({ publicId, token, pickId, title }: { publicId: string; token: string; pickId: string; title: string }) {
  const [state, action, pending] = useActionState(async (previous: RemoveState, data: FormData) => {
    const result = await removePickAction(publicId, token, previous, data);
    if (result.status === "success") window.location.reload();
    return result;
  }, initialState);
  return <form action={action} onSubmit={(event) => { if (!window.confirm(`Remove ${title} from this board?`)) event.preventDefault(); }}>
    <input type="hidden" name="pickId" value={pickId} />
    <button className="remove-button" type="submit" disabled={pending}>{pending ? "Removing..." : `Remove ${title}`}</button>
    {state.message && <p role="status" className="form-error">{state.message}</p>}
  </form>;
}
