export type Mod = { id: string; path: string; provider: string; depends_on: string[] };
export type Part = {
  module: string;
  mpn: string;
  qty: number;
  spare: number;
  supplier: string;
  unit?: string;
  reference?: string;
  original_supplier?: string;
  purchase_url?: string;
};
export type Manifest = {
  id: string;
  title: string;
  modules: Mod[];
  parts: Part[];
  description?: string;
  primary_mcu: string;
};

/** Keep the source URL out of publication drafts. */
export function publicationDraft(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return { manual: params.has('title'), title: params.get('title') || '', description: params.get('description') || '' };
}
export function openProjectLink(repo: string) {
  return 'airbase://open' + new URL(repo).pathname;
}
