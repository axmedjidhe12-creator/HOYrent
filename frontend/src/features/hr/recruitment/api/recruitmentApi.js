import { useHrAction, useHrDownload, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetVacanciesQuery = () => useHrQuery("/recruitment/vacancies");
export const useGetApplicationsQuery = (vacancyId) => useHrQuery(`/recruitment/vacancies/${vacancyId}/applications`);
export const useGetOnboardingQuery = (params) => useHrQuery("/recruitment/onboarding", params);

export function useRecruitmentActions() {
  const [run, busy] = useHrAction();
  const download = useHrDownload();
  return {
    busy,
    createVacancy: (body) => run("/recruitment/vacancies", body),
    updateVacancy: (id, body) => run(`/recruitment/vacancies/${id}`, body, "PUT"),
    deleteVacancy: (id) => run(`/recruitment/vacancies/${id}`, undefined, "DELETE"),
    addCandidate: (vacancyId, body) => run(`/recruitment/vacancies/${vacancyId}/applications`, body),
    updateCandidate: (id, body) => run(`/recruitment/applications/${id}`, body, "PUT"),
    hireCandidate: (id, body) => run(`/recruitment/applications/${id}/hire`, body),
    downloadCv: (id) => download(`/recruitment/applications/${id}/cv`),
    createTask: (body) => run("/recruitment/onboarding", body),
    setTaskStatus: (id, status) => run(`/recruitment/onboarding/${id}`, { status }, "PUT"),
  };
}
