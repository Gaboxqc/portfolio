/**
 * Difficulty names come from the API in English. Returns the translated name
 * when the locale files know it, otherwise the API's own name.
 */
const levelLabel = (translate: (path: string) => string, name: string): string => {
  const key = `project-section.levels.${name}`
  const label = translate(key)
  return label === key ? name : label
}

export default levelLabel
