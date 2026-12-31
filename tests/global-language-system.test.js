const fs = require("fs");
const assert = require("assert");
const html = fs.readFileSync("index.html", "utf8");
const locales = ["km","en","zh","es","hi","ar","fr","pt","ja","ko","vi","th","id","de","ru"];
const allowList = html.match(/const SUPPORTED_APP_LANGUAGES = \[([^\]]+)\]/);
assert(allowList, "Supported app language list must exist");
for (const locale of locales) assert(allowList[1].includes('"'+locale+'"'), "Missing locale "+locale);
for (const [value,label] of [["zh","中文"],["es","Español"],["ar","العربية"],["ja","日本語"],["ko","한국어"],["de","Deutsch"],["ru","Русский"]]) {
  assert(html.includes('<option value="'+value+'">'), "Missing language option "+value);
  assert(html.includes(label), "Missing native language label "+value);
}
assert(html.includes('dictionaries[lang]||dictionaries.en'), "Create Studio must safely fall back to English for incomplete locale packs");
assert(html.includes('document.documentElement.dir=language==="ar"?"rtl":"ltr"'), "Arabic must enable RTL layout direction");
assert(html.includes("const coverageMessages="), "Language coverage status map must exist");
assert(html.includes("untranslated sections are shown in English"), "Untranslated locales must disclose English fallback");
assert(html.includes('localStorage.getItem(APP_LANGUAGE_KEY)'), "Manual language preference must persist");
assert(html.includes('navigator.languages'), "Automatic language detection must inspect device/browser locales");
for (const locale of locales) assert(html.includes(locale+":"), "Missing localized coverage notice for "+locale);
for (const locale of locales) assert(html.includes('<option value="'+locale+'">'), "Missing selectable locale "+locale);
assert(html.includes("const appLabels={"), "Global navigation and library translations must exist.");
for (const locale of locales) {
  assert(new RegExp(locale+':\\{home:"').test(html), "Missing translated navigation labels for "+locale);
  assert(new RegExp(locale+':\\{[^}]*feed:"[^"]+"[^}]*create:"[^"]+"[^}]*library:"[^"]+"[^}]*account:"[^"]+"').test(html), "Incomplete navigation translation for "+locale);
}

console.log("Global language foundation checks passed for "+locales.length+" locale choices.");

assert(html.includes("window.applyAssistantChatLanguage=function"), "AI Chat must re-apply translated labels when the UI language changes");
assert(html.includes('id="assistantSubtitle"'), "AI Chat subtitle must have a localized target");
assert(html.includes('id="assistantMessageLabel"'), "AI Chat message label must have a localized target");
assert(html.includes('id="sambath-chat-clarity-v2"'), "AI Chat clarity and Light Mode button contrast styles must be present");
assert(html.includes('id="sambath-chat-avatar-v1"'), "AI Chat must distinguish assistant and user message avatars");
