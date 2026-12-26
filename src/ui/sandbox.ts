import { requireElement } from "./dom.js";

export async function confirmSandbox(message: string): Promise<boolean> {
  const dialog = requireElement<HTMLDialogElement>("#sandbox-dialog");
  const copy = requireElement("#sandbox-copy");
  const confirm = requireElement<HTMLButtonElement>("#sandbox-confirm");
  const decline = requireElement<HTMLButtonElement>("#sandbox-decline");
  copy.textContent = message;
  dialog.showModal();
  decline.focus();

  return await new Promise((resolve) => {
    const finish = (value: boolean) => {
      confirm.removeEventListener("click", onConfirm);
      decline.removeEventListener("click", onDecline);
      dialog.removeEventListener("cancel", onCancel);
      dialog.close();
      resolve(value);
    };
    const onConfirm = () => finish(true);
    const onDecline = () => finish(false);
    const onCancel = (event: Event) => {
      event.preventDefault();
      finish(false);
    };
    confirm.addEventListener("click", onConfirm);
    decline.addEventListener("click", onDecline);
    dialog.addEventListener("cancel", onCancel);
  });
}
