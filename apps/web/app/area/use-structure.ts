'use client';

import { useEffect, useState } from 'react';

export interface OrganizationStructure {
  departments: { id: string; name: string }[];
  jobTitles: { id: string; name: string; description: string }[];
}

export function useStructure(organizationId: string) {
  const [structure, setStructure] = useState<OrganizationStructure | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setStructure(null);
    setError(false);
    fetch(`/api/organizations/${encodeURIComponent(organizationId)}/structure`, {
      credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('Request failed');
      const data: unknown = await response.json();
      if (!data || typeof data !== 'object' || !('departments' in data) || !('jobTitles' in data) ||
          !Array.isArray(data.departments) || !Array.isArray(data.jobTitles) ||
          ![...data.departments, ...data.jobTitles].every(item => item && typeof item.id === 'string' && typeof item.name === 'string')) {
        throw new Error('Invalid response');
      }
      setStructure(data as OrganizationStructure);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [organizationId]);
  return { structure, error };
}
