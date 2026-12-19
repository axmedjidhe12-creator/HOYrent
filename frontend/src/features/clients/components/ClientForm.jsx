import * as React from "react";
import { SchemaForm } from "@/components/common/SchemaForm";
import { buildInitialFormData } from "@/components/common/schemaFormData";

/**
 * Reusable client form shared by AddClient and EditClient.
 */
export function ClientForm({ mode = "add", initialClient = null, submitting, onSubmit }) {
  const isEdit = mode === "edit";

  const overrides = React.useMemo(() => {
    if (!initialClient) return {};
    return {
      _full_name: initialClient.full_name ?? "",
      _email: initialClient.email ?? "",
      _phone: initialClient.phone ?? "",
      _address: initialClient.address ?? "",
      _licenses: initialClient.licenses ?? "",
      _about_client: initialClient.about_client ?? "",
    };
  }, [initialClient]);

  const schema = React.useMemo(
    () => ({
      _full_name: { type: "text", label: "Full Name", placeholder: "Client full name", group: 1, required: true },
      _email: { type: "email", label: "Email", placeholder: "client@example.com", group: 1, required: true },
      _phone: { type: "phone", label: "Phone", placeholder: "Phone number", group: 1 },
      _licenses: { type: "number", label: "Licenses", placeholder: "Number of licenses", group: 1, required: true },
      _address: { type: "text", label: "Address", placeholder: "Full address", group: 2 },
      _about_client: { type: "textarea", label: "About Client", placeholder: "Notes or description", group: 2, rows: 3 },
    }),
    []
  );

  const [formData, setFormData] = React.useState(() =>
    buildInitialFormData(schema, overrides)
  );

  const groups = [
    { id: 1, name: "Basic Information" },
    { id: 2, name: "Additional Details" },
  ];

  const handleSubmit = () => {
    const payload = {
      _full_name: formData._full_name.value,
      _email: formData._email.value,
      _phone: formData._phone.value,
      _licenses: formData._licenses.value ? Number(formData._licenses.value) : 0,
      _address: formData._address.value,
      _about_client: formData._about_client.value,
    };

    if (isEdit && initialClient?.id != null) {
      payload.id = initialClient.id;
    }

    onSubmit(payload);
  };

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Client" : "Create Client"}
      loading={submitting}
    />
  );
}
