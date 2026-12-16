import { MoreVerticalIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** The three-dot button that opens the actions of a table row. Use it inside DropdownMenu. */
export function RowMenuTrigger() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label="Row actions" />}
          />
        }
      >
        <MoreVerticalIcon />
      </TooltipTrigger>
      <TooltipContent>Row actions</TooltipContent>
    </Tooltip>
  );
}
