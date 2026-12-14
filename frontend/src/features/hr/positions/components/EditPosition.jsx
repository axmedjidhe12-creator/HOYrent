import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useListRecord } from "@/features/hr/lib/useListRecord";
import { usePositionActions } from "../api/positionsApi";
import { PositionForm } from "./PositionForm";

export default function EditPosition({ id, onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { record, loading, error } = useListRecord("/positions", id, "Position");
  const { updatePosition } = usePositionActions();
  return <PositionForm lookups={lookups} loading={loading} error={error} initial={record} onSubmit={(values) => updatePosition(id, values)} onSuccess={onSuccess} onCancel={onCancel} />;
}
