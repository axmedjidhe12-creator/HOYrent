import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { usePositionActions } from "../api/positionsApi";
import { NEW_POSITION } from "./positionFields";
import { PositionForm } from "./PositionForm";

export default function AddPosition({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createPosition } = usePositionActions();
  return <PositionForm lookups={lookups} initial={NEW_POSITION} onSubmit={createPosition} onSuccess={onSuccess} onCancel={onCancel} />;
}
