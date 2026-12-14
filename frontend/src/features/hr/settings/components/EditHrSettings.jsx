import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useGetHrSettingsQuery, useSettingsActions } from "../api/settingsApi";
import { settingsFields } from "./settingsFields";

export default function EditHrSettings({ onSuccess, onCancel }) {
  const { data, loading, error } = useGetHrSettingsQuery();
  const { data: lookups } = useGetLookupsQuery();
  const { updateSettings } = useSettingsActions();
  return (
    <HrFormCard
      loading={loading}
      error={error || (!loading && !data ? "Could not load the settings" : null)}
      initial={data}
      fields={settingsFields(lookups, data)}
      onSubmit={updateSettings}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
