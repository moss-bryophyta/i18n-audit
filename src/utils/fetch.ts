export async function fetchPage(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "i18n-audit/1.0 (https://github.com/moss-bryophyta/i18n-audit)",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return response.text();
}

export async function fetchSitemap(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "i18n-audit/1.0 (https://github.com/moss-bryophyta/i18n-audit)",
      Accept: "application/xml,text/xml,*/*;q=0.8",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return response.text();
}
