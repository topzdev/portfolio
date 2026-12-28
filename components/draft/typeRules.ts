export const TYPE_SECONDS = 30;
/** Only small letters, commas and spaces, so they are quick to type on a phone too. */
export const LINES = [
  "coffee first, code later",
  "it works on my machine",
  "just one more tiny change",
  "more lights make it faster",
  "please do not touch the coffee",
  "fix one bug, find two more",
  "never ship on a friday",
  "who wrote this, oh it was me",
  "read the docs, then ask the ai",
  "the desk goes up, so do i",
  "turn it off and on again",
  "my plant has never seen a bug",
];

/** `typed` is what stands under the line now. `right` and `all` count the letters of the lines before it. */
export type TypeGame = { lines: string[]; at: number; typed: string; right: number; all: number };

const good = (typed: string, line: string) => [...typed].filter((letter, i) => letter === line[i]).length;
export const lineAt = (game: TypeGame, ahead = 0) => game.lines[(game.at + ahead) % game.lines.length];

export function newTypeGame(random = Math.random): TypeGame {
  const lines = [...LINES];
  for (let i = lines.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [lines[i], lines[other]] = [lines[other], lines[i]];
  }
  return { lines, at: 0, typed: "", right: 0, all: 0 };
}

/** `value` is all that is typed for this line. Phones like to start with a capital letter, so those count too. */
export function typeIn(game: TypeGame, value: string): TypeGame {
  const line = lineAt(game), typed = value.toLowerCase().trimStart().slice(0, line.length);
  if (typed.length < line.length) return { ...game, typed };
  return { ...game, at: game.at + 1, typed: "", right: game.right + good(typed, line), all: game.all + line.length };
}

/** Five letters count as one word, like in every typing test. */
export function typeScore(game: TypeGame) {
  const right = game.right + good(game.typed, lineAt(game)), all = game.all + game.typed.length;
  return { words: Math.round((right / 5) * (60 / TYPE_SECONDS)), right: all ? Math.round((right / all) * 100) : 0 };
}
