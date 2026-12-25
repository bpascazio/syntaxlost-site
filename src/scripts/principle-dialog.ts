function openDialog(dialog: HTMLDialogElement) {
  if (dialog.open) return;
  dialog.showModal();
}

function closeDialog(dialog: HTMLDialogElement) {
  if (!dialog.open) return;
  dialog.close();
}

function dialogFor(slug: string): HTMLDialogElement | null {
  return document.querySelector<HTMLDialogElement>(`dialog.principle-dialog[data-principle="${slug}"]`);
}

document.querySelectorAll<HTMLButtonElement>('[data-principle-open]').forEach((button) => {
  button.addEventListener('click', () => {
    const slug = button.dataset.principleOpen;
    if (!slug) return;
    const dialog = dialogFor(slug);
    if (dialog) openDialog(dialog);
  });
});

document.querySelectorAll<HTMLDialogElement>('dialog.principle-dialog').forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-principle-close]').forEach((button) => {
    button.addEventListener('click', () => closeDialog(dialog));
  });
});

const hash = window.location.hash.replace(/^#/, '');
if (hash) {
  const dialog = dialogFor(hash);
  if (dialog) openDialog(dialog);
}
