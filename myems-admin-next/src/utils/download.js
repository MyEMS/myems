import { getUser } from '@/utils/storage';
import { expireLocalSession, isSessionExpiredDescription } from '@/utils/session';

/**
 * Download an uploaded object from /upload/{uuid} with the current admin
 * session. A plain <a href> cannot send User-UUID / Token, so the file is
 * fetched and saved through a blob URL.
 */
export async function downloadUpload(uuid, fileName) {
  const user = getUser();
  if (!user || !user.uuid || !user.token) {
    expireLocalSession('API.INVALID_USER_UUID');
    throw new Error('API.INVALID_USER_UUID');
  }

  const response = await fetch('/upload/' + encodeURIComponent(uuid), {
    headers: {
      'User-UUID': user.uuid,
      Token: user.token
    }
  });

  if (!response.ok) {
    let description = 'API.ERROR';
    try {
      const payload = await response.json();
      if (payload && payload.description) {
        description = payload.description;
      }
    } catch {
      // Non-JSON error bodies keep the generic API.ERROR key.
    }
    if (isSessionExpiredDescription(description)) {
      expireLocalSession(description);
    }
    const error = new Error(description);
    error.description = description;
    throw error;
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName || uuid;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
