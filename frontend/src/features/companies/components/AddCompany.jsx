import { toast } from "sonner";
import { useCreateCompanyMutation } from "@/features/companies/api/companiesApiSlice";
import { CompanyForm } from "./CompanyForm";

export default function AddCompany({ onSuccess }) {
  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await createCompany(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Created") {
        toast.error("Could not create company", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Company created successfully");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create company", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <CompanyForm
      mode="add"
      submitting={isCreating}
      onSubmit={handleSubmit}
    />
  );
}
