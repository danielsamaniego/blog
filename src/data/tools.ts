export const toolPages = ['json', 'base64', 'url', 'text'] as const;
export type Tool = 'tools' | typeof toolPages[number];
