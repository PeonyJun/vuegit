// GitHub 常见语言对应的颜色（与 github linguist 一致的主子集）
export const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  Go: '#00ADD8',
  Rust: '#dea584',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  PHP: '#4F5D95',
  Ruby: '#701516',
  Shell: '#89e051',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Vue: '#41b883',
  Kotlin: '#A97BFF',
  Swift: '#F05138',
  Dart: '#00B4AB',
  SQL: '#e38c00',
  'Jupyter Notebook': '#DA5B0B',
  Markdown: '#083fa1',
  Dockerfile: '#384d54',
  Makefile: '#427819',
  Lua: '#000080',
  R: '#198CE7',
  Perl: '#0298c3',
  Elixir: '#6e4a7e',
  Clojure: '#db5855',
  HCL: '#844FBA',
  ObjectiveC: '#438eff',
  Assembly: '#6E4C13',
  Haskell: '#5e5086',
  Scala: '#c22d40',
  Groovy: '#4298b8',
  Zig: '#ec915c',
  'PowerShell': '#012456',
  'TeX': '#3D6117',
  'Vim script': '#199f4b',
}

export function getLanguageColor(lang: string | null | undefined): string {
  if (!lang) return 'transparent'
  const normalized = LANGUAGE_COLORS[lang] || LANGUAGE_COLORS[Object.keys(LANGUAGE_COLORS).find((k) => k.toLowerCase() === lang.toLowerCase()) || '']
  return normalized || 'transparent'
}
