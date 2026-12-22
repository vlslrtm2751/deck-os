import ko from './ko.json'

const dictionary = ko as Record<string, string>

export const t = (key: string, params?: Record<string, string | number>) => {
  const template = dictionary[key] ?? key

  if (!params) {
    return template
  }

  return Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template,
  )
}
