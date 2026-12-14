import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useSalaryActions } from "../api/salaryApi";
import { NEW_COMPONENT, componentBody } from "./salaryComponentFields";
import { SalaryComponentForm } from "./SalaryComponentForm";

export default function AddSalaryComponent({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createComponent } = useSalaryActions();
  return <SalaryComponentForm lookups={lookups} initial={NEW_COMPONENT} onSubmit={(values) => createComponent(componentBody(values))} onSuccess={onSuccess} onCancel={onCancel} />;
}
