import assert from "node:assert";
import { isKanye } from "../components/draft/setup/kanye";

const song = (artist: string, title = "Song") => ({ artist, title });
for (const one of [song("Kanye West"), song("KanyeWestVEVO"), song("Ye"), song("¥$"), song("Some channel", "Kanye West - Stronger")]) assert(isKanye(one), `${one.artist} ${one.title}`);
for (const one of [song("Yeat"), song("Years & Years"), song("Daft Punk", "Bye bye, ye olde"), song("", "Song 1")]) assert(!isKanye(one), `${one.artist} ${one.title}`);
console.log("check-kanye ok");
