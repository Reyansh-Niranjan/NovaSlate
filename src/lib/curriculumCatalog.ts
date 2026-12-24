export type ClassNumber =
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "11"
  | "12";

export type StreamKey = "all" | "science" | "commerce" | "arts" | "humanities";

export interface ChapterItem {
  code: string;
  name: string;
}

export interface SubjectData {
  label: string;
  icon: string;
  chapters?: ChapterItem[];
  groups?: Array<{ label: string; chapters: ChapterItem[] }>;
}

export interface BookMatch {
  subject: SubjectData;
  chapters: ChapterItem[];
  activeChapter?: ChapterItem;
}

export interface SubjectSummary {
  cacheKey: string;
  label: string;
  icon: string;
  chapterCount: number;
  data: SubjectData;
}

export const IA_BUCKET = "novaslate-ncert-library";

export function getInternetArchiveUrl(fullPath: string): string {
  const clean = fullPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const safe = clean.split("/").map((seg) => encodeURIComponent(seg)).join("/");
  return `https://archive.org/download/${IA_BUCKET}/${safe}`;
}

export function isBoardClass(classNum: string | number): boolean {
  const num = String(classNum).replace(/\D/g, "");
  return num === "10" || num === "12";
}

export function getSubjectChapters(subj?: SubjectData | null): ChapterItem[] {
  if (!subj) return [];
  if (subj.chapters && subj.chapters.length > 0) return subj.chapters;
  if (subj.groups && subj.groups.length > 0) {
    return subj.groups.flatMap((g) => g.chapters || []);
  }
  return [];
}

// StudyOS was dropped; catalog lookup will be wired to the rebuilt scraper/Supabase catalog.
export function getSubject(_cacheKey: string): SubjectData | undefined {
  return undefined;
}

export function getSubjectListForClass(
  _classNum: string,
  _stream: StreamKey = "all"
): SubjectSummary[] {
  return [];
}

export function resolveBookMatch(
  _fullPathOrTitle: string,
  _classNum?: string,
  _subjectName?: string
): BookMatch | null {
  return null;
}
