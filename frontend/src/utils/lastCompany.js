export const lastCompanyStorageKey = 'careerx-last-company';

export function saveLastCompany(payload) {
  try {
    localStorage.setItem(lastCompanyStorageKey, JSON.stringify(payload));
  } catch {
    // localStorage may be unavailable in private browsing; ignore.
  }
}

export function getLastCompany() {
  try {
    const raw = localStorage.getItem(lastCompanyStorageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
