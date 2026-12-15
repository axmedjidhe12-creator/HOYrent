import { useId, useState } from "react";
import { ArrowRightIcon, InboxIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { BrandLockup, BrandLogo } from "@/components/common/BrandLogo";
import { ContentPanel } from "@/components/common/ContentPanel";
import { DataTable } from "@/components/common/DataTable";
import { ListingImage } from "@/components/common/ListingImage";
import { RoleBadge } from "@/components/common/RoleBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { VerifiedBadge } from "@/components/common/VerifiedBadge";
import { ErrorAlert } from "@/components/error-alert";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PropertyCard } from "@/features/landing/components/PropertyCard";
import { confirmAction } from "@/lib/confirm";

const COLORS = [
  ["background", "bg-background"],
  ["background-subtle", "bg-background-subtle"],
  ["card", "bg-card"],
  ["muted-surface", "bg-muted-surface"],
  ["foreground", "bg-foreground"],
  ["primary", "bg-primary"],
  ["secondary", "bg-secondary"],
  ["accent-subtle", "bg-accent-subtle"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["info", "bg-info"],
];

const TYPE = [
  ["text-hero-mobile", "Hero"],
  ["text-h1", "Heading 1"],
  ["text-h2", "Heading 2"],
  ["text-h3", "Heading 3"],
  ["text-base", "Body, public pages"],
  ["text-sm", "Body, dashboards"],
  ["text-stat tabular-nums", "12,480"],
  ["text-price tabular-nums", "450 USD"],
];

const BUTTONS = [
  ["default", "Primary"],
  ["secondary", "Secondary"],
  ["outline", "Outline"],
  ["ghost", "Ghost"],
  ["link", "Link"],
  ["destructive", "Destructive"],
];

// Draws the focus ring without the keyboard, for looking at only.
const FOCUSED = "outline-2 outline-offset-2 outline-ring outline-solid";

const STATUSES = ["active", "paid", "approved", "pending", "awaiting_confirmation", "failed", "rejected", "cancelled", "under_review", "rented", "draft"];

const ROWS = [
  { id: 1, title: "Villa Lido Beach", city: "Mogadishu", status: "active", rent: 1500, bedrooms: 5 },
  { id: 2, title: "Studio Yar", city: "Hargeisa", status: "pending", rent: 150, bedrooms: 1 },
  { id: 3, title: "Guri Weyn", city: "Garowe", status: "rejected", rent: 400, bedrooms: 4 },
];

const COLUMNS = [
  { accessorKey: "title", header: "Listing" },
  { accessorKey: "city", header: "City" },
  { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  { accessorKey: "bedrooms", header: "Bedrooms" },
  { accessorKey: "rent", header: "Rent", cell: ({ row }) => `${row.original.rent.toLocaleString()} USD` },
];

const LISTING = {
  id: "example",
  title: "Example listing without a photograph",
  property_type: "House",
  city: "Hargeisa",
  country: "Somalia",
  price: 450,
  currency: "USD",
  bedrooms: 3,
  bathrooms: 1,
  area_sqm: 140,
  is_verified: true,
  images: [],
};

function Section({ title, children }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="border-b pb-2 text-h3">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="w-24 shrink-0 text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

export function ComponentShowcase() {
  const id = useId();
  const [navItem, setNavItem] = useState("Dashboard");

  return (
    <div className="flex flex-col gap-10 text-sm">
      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-8">
          <BrandLockup />
          <BrandLogo className="h-12! w-auto!" />
        </div>
      </Section>

      <Section title="Colours">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLORS.map(([name, className]) => (
            <div key={name} className="flex flex-col gap-1">
              <span className={`h-12 rounded-md border ${className}`} />
              <span className="text-xs text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        {TYPE.map(([className, text]) => (
          <p key={className} className={className}>
            {text}
          </p>
        ))}
      </Section>

      <Section title="Buttons">
        <Row label="Default">
          {BUTTONS.map(([variant, text]) => (
            <Button key={variant} variant={variant}>
              {text}
            </Button>
          ))}
        </Row>
        <Row label="Focus">
          {BUTTONS.map(([variant, text]) => (
            <Button key={variant} variant={variant} className={FOCUSED}>
              {text}
            </Button>
          ))}
        </Row>
        <Row label="Disabled">
          {BUTTONS.map(([variant, text]) => (
            <Button key={variant} variant={variant} disabled>
              {text}
            </Button>
          ))}
        </Row>
        <Row label="Loading">
          <Button disabled>
            <Spinner /> Saving
          </Button>
        </Row>
        <Row label="Sizes">
          <Button size="sm">Compact 32</Button>
          <Button>Default 36</Button>
          <Button size="lg">Public 44</Button>
          <Button size="icon" variant="outline" aria-label="Add">
            <PlusIcon />
          </Button>
        </Row>
      </Section>

      <Section title="Badges">
        <Row label="Status">
          {STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </Row>
        <Row label="Roles">
          <RoleBadge role="Super Admin" />
          <RoleBadge role="Landlord" />
          <RoleBadge role="Tenant" />
        </Row>
        <Row label="Listing">
          <VerifiedBadge />
          <Badge variant="outline">Apartment</Badge>
        </Row>
        <Row label="Highlight">
          <Badge>Popular</Badge>
        </Row>
      </Section>

      <Section title="Forms">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${id}-empty`}>Empty</FieldLabel>
            <Input id={`${id}-empty`} placeholder="City or area" />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-filled`}>Filled</FieldLabel>
            <Input id={`${id}-filled`} defaultValue="Hargeisa" />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-focus`}>Focus</FieldLabel>
            <Input id={`${id}-focus`} defaultValue="Hargeisa" className={`border-ring ${FOCUSED}`} />
          </Field>
          <Field data-disabled="true">
            <FieldLabel htmlFor={`${id}-disabled`}>Disabled</FieldLabel>
            <Input id={`${id}-disabled`} defaultValue="Hargeisa" disabled />
          </Field>
          <Field data-invalid="true">
            <FieldLabel htmlFor={`${id}-invalid`}>Error</FieldLabel>
            <Input id={`${id}-invalid`} defaultValue="abc" aria-invalid="true" />
            <FieldError>Enter a number.</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-select`}>Select</FieldLabel>
            <Select defaultValue="House">
              <SelectTrigger id={`${id}-select`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="House">House</SelectItem>
                <SelectItem value="Villa">Villa</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-native`}>Native select</FieldLabel>
            <NativeSelect id={`${id}-native`} className="w-full">
              <NativeSelectOption value="all">All statuses</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-text`}>Text area</FieldLabel>
            <Textarea id={`${id}-text`} placeholder="Notes" />
            <FieldDescription>Optional.</FieldDescription>
          </Field>
        </div>
        <Row label="Checkbox">
          <Checkbox aria-label="Not selected" />
          <Checkbox aria-label="Selected" defaultChecked />
          <Checkbox aria-label="Partly selected" indeterminate />
          <Checkbox aria-label="Disabled" defaultChecked disabled />
        </Row>
        <Row label="Radio">
          <RadioGroup defaultValue="a" className="flex w-auto gap-3" aria-label="Example choice">
            <RadioGroupItem value="a" aria-label="First" />
            <RadioGroupItem value="b" aria-label="Second" />
          </RadioGroup>
        </Row>
        <Row label="Switch">
          <Switch aria-label="Off" />
          <Switch aria-label="On" defaultChecked />
          <Switch aria-label="Disabled" defaultChecked disabled />
        </Row>
      </Section>

      <Section title="Navigation">
        <Row label="Header">
          <span className="flex h-12 items-center border-y-2 border-transparent border-b-primary font-medium">Active</span>
          <span className="flex h-12 items-center font-medium text-muted-foreground">Link</span>
        </Row>
        <div className="flex w-56 flex-col gap-1">
          {["Dashboard", "Properties", "Landlords"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setNavItem(item)}
              data-active={navItem === item || undefined}
              className="relative flex h-8 items-center rounded-md px-3 text-left hover:bg-muted-surface data-active:bg-muted-surface data-active:font-semibold data-active:before:absolute data-active:before:inset-y-1 data-active:before:left-0 data-active:before:w-[3px] data-active:before:rounded-full data-active:before:bg-primary"
            >
              {item}
            </button>
          ))}
        </div>
        <Tabs defaultValue="one">
          <TabsList>
            <TabsTrigger value="one">Requests</TabsTrigger>
            <TabsTrigger value="two">Balances</TabsTrigger>
          </TabsList>
          <TabsContent value="one">Requests tab.</TabsContent>
          <TabsContent value="two">Balances tab.</TabsContent>
        </Tabs>
      </Section>

      <Section title="Cards and images">
        <div className="grid gap-4 sm:grid-cols-2">
          <PropertyCard property={LISTING} />
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Card</CardTitle>
                <CardDescription>Surface, border and 12px corners.</CardDescription>
              </CardHeader>
              <CardContent className="text-stat tabular-nums">900 USD</CardContent>
              <CardFooter>Footer</CardFooter>
            </Card>
            <ContentPanel title="Panel" description="Used for forms and details.">
              Content
            </ContentPanel>
            <div className="h-32 overflow-hidden rounded-lg border">
              <ListingImage src="/missing-photo.jpg" title="Photograph that failed to load" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Tables">
        <DataTable columns={COLUMNS} data={ROWS} printTitle="Listings" />
        <p className="text-xs text-muted-foreground">Compact</p>
        <DataTable
          columns={COLUMNS}
          data={ROWS}
          density="compact"
          searchable={false}
          enableColumnSelection={false}
          enablePrint={false}
          enableViewToggle={false}
        />
      </Section>

      <Section title="Messages and empty states">
        <Alert>
          <InboxIcon />
          <AlertTitle>Information</AlertTitle>
          <AlertDescription>Your request is waiting for review.</AlertDescription>
        </Alert>
        <ErrorAlert description="We could not load this page. Please try again." />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia>
              <BrandLogo className="h-10! w-auto!" />
            </EmptyMedia>
            <EmptyTitle>No listings yet</EmptyTitle>
            <EmptyDescription>New verified homes appear here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
        <Row label="Loading">
          <Spinner />
          <Skeleton className="h-4 w-40" />
        </Row>
      </Section>

      <Section title="Dialogs">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>
              Open dialog <ArrowRightIcon />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Dialog</DialogTitle>
                <DialogDescription>Forms and details open here.</DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
          <Button
            variant="destructive"
            onClick={() => confirmAction({ title: "Delete this example?", action: "Delete" })}
          >
            <Trash2Icon /> Confirm a deletion
          </Button>
          <Button variant="outline" onClick={() => toast.success("Saved")}>
            Show a message
          </Button>
        </div>
      </Section>
    </div>
  );
}
