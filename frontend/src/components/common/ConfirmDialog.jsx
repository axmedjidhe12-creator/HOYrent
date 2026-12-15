import { useEffect, useRef, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { setConfirmHandler } from "@/lib/confirm";

/** Shows the questions asked with confirmAction(). */
export function ConfirmDialog() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState({});
  const resolveRef = useRef(null);

  const answer = (value) => {
    resolveRef.current?.(value);
    resolveRef.current = null;
    setOpen(false);
  };

  useEffect(() => {
    setConfirmHandler(
      (next) =>
        new Promise((resolve) => {
          resolveRef.current?.(false);
          resolveRef.current = resolve;
          setQuestion(next);
          setOpen(true);
        })
    );
    return () => setConfirmHandler(null);
  }, []);

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && answer(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{question.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {question.description ??
              (question.destructive ? "This cannot be undone." : "Please confirm to continue.")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Go back</AlertDialogCancel>
          <AlertDialogAction
            variant={question.destructive ? "destructive" : "default"}
            onClick={() => answer(true)}
          >
            {question.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
