import { toast } from "sonner";
import {
  useGetCompanyQuery,
  useUpdateCompanyMutation,
} from "@/features/companies/api/companiesApiSlice";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { CompanyForm } from "./CompanyForm";

export default function EditCompany({ companyId, onSuccess }) {
  const {
    data: company,
    isLoading,
    isError,
  } = useGetCompanyQuery(companyId, { skip: !companyId });
  const [updateCompany, { isLoading: isUpdating }] = useUpdateCompanyMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await updateCompany(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Updated") {
        toast.error("Could not update company", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Company updated successfully");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not update company", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !company) {
    return (
      <ErrorAlert
        title="Failed to load company"
        description="We could not load this company's details. Please try again."
      />
    );
  }

  return (
    <CompanyForm
      mode="edit"
      initialCompany={company}
      submitting={isUpdating}
      onSubmit={handleSubmit}
    />
  );
}
