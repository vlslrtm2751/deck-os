import ko from './ko.json'

const dictionary = ko as Record<string, string>

export const t = (key: string) => dictionary[key] ?? key
