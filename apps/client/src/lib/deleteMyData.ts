import { forgetReader } from '@/lib/api/reader';
import { emptyPersisted } from '@/lib/persisted';
import { queryClient } from '@/lib/queries';
import { keepOnly } from '@/lib/recordings';

/**
 * Deletes everything this person made. Their theme stays, because it says nothing about them.
 *
 * Books and entries are only on this device today. When they move to the backend, call
 * `DELETE /v1/me` first (backend plan, 5.7), and stop here if it fails.
 */
export async function deleteMyData(): Promise<void> {
  await keepOnly([]);
  await emptyPersisted();
  await forgetReader();
  // Not awaited: it also asks the backend again, which can be slow or offline
  void queryClient.resetQueries();
}
