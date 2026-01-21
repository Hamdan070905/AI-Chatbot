const store = new Map<string, any>();

export async function getMemory(userId?: string) {
  if (!userId) return {};
  return store.get(userId) || {};
}

export async function setMemory(userId: string, data: any) {
  const current = store.get(userId) || {};
  store.set(userId, { ...current, ...data });
}
