let ask = null;

/** Called by ConfirmDialog, which is mounted once for the whole app. */
export function setConfirmHandler(handler) {
  ask = handler;
}

/**
 * Asks the user to confirm and resolves to true or false.
 * `action` names the confirm button; pass `destructive: false` for steps that
 * need a question but remove nothing.
 */
export function confirmAction({ title, description, action, destructive = true }) {
  return ask
    ? ask({ title, description, action, destructive })
    : Promise.resolve(window.confirm(title));
}
