/** A subject gets «ذاكر وامتحن» and «السبورة» from its own content, not from a hard-coded list:
    any subject with at least one published lecture shows them. */
export function hasLectures(chapters: number | unknown[] | null | undefined): boolean {
  if (Array.isArray(chapters)) return chapters.length > 0
  return typeof chapters === 'number' && chapters > 0
}

/** «ذاكر وامتحن» and «السبورة» are live for the approved subject only until the shape is signed off. */
export const STUDY_SUBJECT_IDS = [
  '62285d22-8b5c-44af-a080-2852075310a2',
  '6c676e9d-c3b9-4f31-910e-c19402f7248a',
  '0a3a37bf-2716-4bcc-91f1-49c8193cfba3',
  '0b46f5c8-0fb0-4169-a6b5-4674685b61f3',
]

/** The board is open on every subject that has published lectures; the study page is not. */
export const BOARD_SUBJECT_IDS = [
  '62285d22-8b5c-44af-a080-2852075310a2',
  '6c676e9d-c3b9-4f31-910e-c19402f7248a',
  '0a3a37bf-2716-4bcc-91f1-49c8193cfba3',
  '0b46f5c8-0fb0-4169-a6b5-4674685b61f3',
]
