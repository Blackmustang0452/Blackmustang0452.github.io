export function hasAuthoredNumber(text) {
  const heading = text.trim();
  // Dates are titles, not section counters (for example “12 月联合声明”).
  if (/^\d{1,4}\s*[年月日]|^\d{4}[-./]\d{1,2}(?:[-./]\d{1,2})?(?:\s|$)/u.test(heading)) return false;
  return /^(?:第[零〇一二三四五六七八九十百千两\d]+[章节篇部]|[零〇一二三四五六七八九十百千两]+[、.．:：)）]|[（(][零〇一二三四五六七八九十百千两\d]+[)）]|\d+(?:[.．]\d+)*(?:[、:：)）]|[.．](?!\d)|\s)|[IVXLCDM]+[.)]\s)/u.test(heading);
}

export function usesAuthoredToc(headings) {
  // Mixed outlines must not acquire an unrelated second numbering scheme.
  return headings.some(heading => heading.depth >= 2 && hasAuthoredNumber(heading.text));
}
