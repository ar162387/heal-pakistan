export function renderPublic(
  url: URL,
  env: Record<string, string>,
  template: () => Promise<string>,
): Promise<{ status: number; headers: Record<string, string>; body: string }>;
