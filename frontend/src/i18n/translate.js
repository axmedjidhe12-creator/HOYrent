/**
 * English → Somali text. The app is written in English; when Somali is chosen,
 * jsx-runtime.js passes every text it draws through `translate`. Only what is drawn
 * changes: values, routes and requests stay as they are.
 */

const MONTHS = {
  January: "Jannaayo", February: "Febraayo", March: "Maarso", April: "Abriil",
  May: "Maajo", June: "Juun", July: "Luulyo", August: "Agoosto", September: "Sebtembar",
  October: "Oktoobar", November: "Nofembar", December: "Diseembar",
  Apr: "Abr", Jul: "Lul", Aug: "Ago", Sep: "Seb", Oct: "Okt", Nov: "Nof", Dec: "Dis",
};
const MONTH_NAME = new RegExp(`\\b(${Object.keys(MONTHS).join("|")})\\b`, "g");
const DATE_TEXT =
  /^(?:\d{1,2} )?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?(?: \d{1,4})?(?:,? \d{4})?$/;

/** These hold a status or another known word, never free text such as the title of a home. */
const STATUS_PATTERNS = new Set([
  "Landlord {}", "Property {}", "Document {}", "Correction {}", "Application {}", "Leave request {}",
  "All {}",
]);

let words = null;
let patterns = [];
let cache = new Map();

/** Pass the dictionary to translate with, or null for English. */
export function setDictionary(dictionary) {
  words = dictionary;
  cache = new Map();
  patterns = Object.entries(dictionary ?? {})
    .filter(([key]) => key.includes("{}"))
    .map(([key, text]) => {
      const parts = key.split("{}");
      const source = parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\s\\S]*?)");
      return {
        regex: new RegExp(`^${source}$`),
        text,
        statusOnly: STATUS_PATTERNS.has(key),
        size: parts.join("").length,
      };
    })
    // The most specific pattern is tried first.
    .sort((a, b) => b.size - a.size);
}

const lookUp = (text) => (Object.hasOwn(words, text) ? words[text] : undefined);

/** A word or status in any case ("under_review", "pending"), or a count ("3 events"). */
function findWord(text) {
  const found = lookUp(text);
  if (found !== undefined) return found;

  if (/^[a-z][a-z_ ]*$/.test(text)) {
    const spaced = text.replace(/_/g, " ");
    const capital = lookUp(spaced[0].toUpperCase() + spaced.slice(1));
    if (capital !== undefined) return capital[0].toLowerCase() + capital.slice(1);
  }

  const count = /^([\d,.]+%?) ([A-Za-z].*)$/.exec(text);
  if (count) {
    // "# word" is the form a word takes after a number ("1 shirkad", not "1 Shirkadda").
    const rest = lookUp(`# ${count[2]}`) ?? findWord(count[2]);
    if (rest !== undefined) return `${count[1]} ${rest}`;
  }

  if (DATE_TEXT.test(text)) return text.replace(MONTH_NAME, (name) => MONTHS[name]);
  return undefined;
}

function findText(text) {
  const word = findWord(text);
  if (word !== undefined) return word;

  for (const { regex, text: template, statusOnly } of patterns) {
    const match = regex.exec(text);
    if (!match || (statusOnly && findWord(match[1]) === undefined)) continue;
    let slot = 0;
    return template.replace(/\{\}/g, () => {
      const value = match[++slot];
      return findWord(value) ?? value;
    });
  }

  if (text.includes(" · ")) {
    const parts = text.split(" · ");
    const translated = parts.map((part) => findText(part) ?? part);
    if (translated.some((part, index) => part !== parts[index])) return translated.join(" · ");
  }
  return undefined;
}

/** The text in the chosen language, or the same text when there is no translation. */
export function translate(value) {
  if (!words || typeof value !== "string") return value;
  const known = cache.get(value);
  if (known !== undefined) return known;

  const text = value.replace(/\s+/g, " ").trim();
  let result = value;
  if (/[A-Za-z]{2}/.test(text)) {
    const found = findText(text);
    if (found !== undefined) {
      result = /^\s*/.exec(value)[0] + found + /\s*$/.exec(value)[0];
    }
  }
  if (cache.size > 5000) cache.clear();
  cache.set(value, result);
  return result;
}

/** The labels a select shows for its value: a list of { value, label } or a value → label object. */
export function translateItems(items) {
  if (!words || !items) return items;
  if (Array.isArray(items)) return items.map((item) => ({ ...item, label: translate(item.label) }));
  return Object.fromEntries(Object.entries(items).map(([value, label]) => [value, translate(label)]));
}

export const isTranslating = () => words !== null;
