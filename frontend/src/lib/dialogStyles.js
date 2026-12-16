/** Shared by Dialog and AlertDialog. */
export const DIALOG_OVERLAY =
  "fixed inset-0 isolate z-50 bg-overlay/60 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0";

/** A sheet at the bottom of a phone, a centred window from 640px. */
export const DIALOG_POPUP =
  "fixed inset-x-0 bottom-0 z-50 grid max-h-[90dvh] w-full gap-4 overflow-y-auto rounded-t-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg duration-200 outline-none data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-8 data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-bottom-8 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-sm sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95 sm:data-closed:slide-out-to-bottom-0 sm:data-closed:zoom-out-95";

export const DIALOG_FOOTER =
  "-mx-4 -mb-4 flex flex-col-reverse gap-2 border-t bg-background-subtle p-4 sm:flex-row sm:justify-end";
