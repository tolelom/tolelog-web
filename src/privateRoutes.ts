export const PRIVATE_ROUTE_PATHS = ['settings', 'drafts', 'editor', 'editor/:postId', 'editor_private'] as const;

export type PrivateRoutePath = (typeof PRIVATE_ROUTE_PATHS)[number];
