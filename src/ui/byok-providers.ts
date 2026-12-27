export function showByokProviders(): void {
  const help = document.querySelector(".ns-key-help");
  const key = document.querySelector("#ns-key");
  if (!(help instanceof HTMLElement) || !(key instanceof HTMLInputElement)) {
    return;
  }
  if (!key.value.trim()) {
    help.hidden = false;
  }
}
