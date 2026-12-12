import { useGetGroupedPermissionsQuery } from "@/features/permissions/api/permissionsApiSlice";
import { ErrorAlert } from "@/components/error-alert";
import { ContentPanel } from "@/components/common/ContentPanel";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";

export default function PermissionsPage() {
  const { data: categories = [], isLoading, isError } =
    useGetGroupedPermissionsQuery();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorAlert
        title="Failed to load permissions"
        description="We could not fetch the permissions list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <h1 className="text-2xl font-semibold tracking-tight">Permissions</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((category) => (
          <ContentPanel key={category.id} title={category.name}>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {category.permissions?.map((perm) => (
                <li key={perm.id}>{perm.permission}</li>
              ))}
            </ul>
          </ContentPanel>
        ))}
      </div>
    </PageContainer>
  );
}
