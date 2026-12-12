/**
 * Map pending landlord/property verifications into the dashboard DataTable row shape.
 */
export function mapPendingToTableRows(pending) {
  const landlords = (pending?.landlords || []).map((landlord) => {
    const user = landlord.LandlordUser;
    const name =
      landlord.business_name ||
      `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
      `Landlord #${landlord.id}`;

    return {
      id: landlord.id,
      header: name,
      type: "Landlord",
      status: "In Process",
      target: String(landlord.id),
      limit: landlord.national_id || landlord.city || "—",
      reviewer: user?.email || user?.phone || "Assign reviewer",
      entityType: "landlord",
      entityId: landlord.id,
    };
  });

  const properties = (pending?.properties || []).map((property) => {
    const landlord = property.PropertyLandlord;
    return {
      id: 1_000_000 + property.id,
      header: property.title || `Property #${property.id}`,
      type: "Property",
      status: "In Process",
      target: String(property.id),
      limit: property.city || property.property_type || "—",
      reviewer:
        landlord?.email ||
        `${landlord?.first_name ?? ""} ${landlord?.last_name ?? ""}`.trim() ||
        "Assign reviewer",
      entityType: "property",
      entityId: property.id,
    };
  });

  return [...landlords, ...properties];
}
