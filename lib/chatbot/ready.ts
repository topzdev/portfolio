/**
 * Which questions have a ready answer, so they never reach the paid AI.
 *
 * The one rule: every word of the question must be accounted for. A word the matched topic does not know ("salary"
 * in a skills question, "still", "not", "best") means no match, and the question goes on as before. Where known
 * words can still add up to another question ("can I work for you"), a `block` turns it away. A wrong confident
 * answer is worse than none. After a change here, run: bun scripts/check-chat.ts
 */
import * as a from "@/lib/chatbot/answers";
import { posts } from "@/lib/blog";
import { sideProjects, workProjects } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";

export type ReadyAnswer = { id: string; answer: string };

const list = (text: string) => text.split(" ").filter(Boolean);

/** Words that change nothing about what is asked. */
const FILLER = list(
  "a an the is are am was were be do does did you your yours he him his christian christians lugod topz topzdev i me we us can could would will may " +
    "please kindly what which tell show give list about some any have has had got of to in on at for with and also so know more kind type sort all just really actually want how um hmm well",
);

/** Politeness that can sit anywhere. */
const POLITE = new Set(["po", "sir", "maam", "mam"]);

const SLANG: Record<string, string> = {
  u: "you", ur: "your", r: "are", whats: "what is", whos: "who is", wheres: "where is", hows: "how is", wat: "what", wut: "what", teh: "the", wher: "where",
  abt: "about", pls: "please", plz: "please", thx: "thanks", ty: "thanks", tnx: "thanks", tysm: "thank you so much", sup: "what is up", wassup: "what is up",
  hbu: "how about you", exp: "experience", edu: "education", proj: "project", projs: "projects", pcs: "pc", yr: "year", yrs: "years", rn: "now",
  ig: "instagram", fb: "facebook", gh: "github", cv: "resume", remotely: "remote", im: "i am", ive: "i have", btw: "",
  yoe: "years of experience", cp: "mobile", cellphone: "mobile", gmail: "email", hireable: "available", skillset: "skills", fav: "favorite", fave: "favorite",
  dont: "do not", didnt: "did not", doesnt: "does not", cant: "can not", isnt: "is not", arent: "are not", wont: "will not", havent: "have not", wasnt: "was not",
};

/** Names written as more than one word, read as one. */
const PHRASES: [string, string][] = [
  ["next js", "nextjs"], ["react js", "reactjs"], ["vue js", "vuejs"], ["nuxt js", "nuxtjs"], ["node js", "nodejs"], ["nest js", "nestjs"],
  ["adonis js", "adonisjs"], ["three js", "threejs"], ["type script", "typescript"], ["java script", "javascript"], ["my sql", "mysql"],
  ["postgre sql", "postgresql"], ["mongo db", "mongodb"], ["chat gpt", "chatgpt"], ["claude code", "claude"], ["front end", "frontend"],
  ["back end", "backend"], ["full stack", "fullstack"], ["e mail", "email"], ["linked in", "linkedin"], ["ko fi", "kofi"],
  ["mouse pad", "mousepad"], ["key board", "keyboard"], ["head set", "headset"], ["game pad", "gamepad"], ["mother board", "motherboard"],
  ["hard drive", "harddrive"], ["graphics card", "gpu"], ["graphic card", "gpu"], ["video card", "gpu"], ["power supply", "psu"],
  ["operating system", "os"], ["artificial intelligence", "ai"], ["set up", "setup"], ["web dev 200", "webdev200"], ["webdev 200", "webdev200"],
  ["web dev200", "webdev200"], ["3 d", "3d"], ["mini games", "minigames"], ["mini game", "minigames"], ["curriculum vitae", "resume"],
  ["time zone", "timezone"], ["right now", "now"], ["skill set", "skills"], ["mobile no", "mobile number"], ["share itinerary", "shareitinerary"], ["bro code", "brocode"],
  ["home of dev", "homeofdevs"], ["home of devs", "homeofdevs"], ["link tree clone", "linktreeclone"], ["link tree", "linktree"],
  ["tup voting", "tupvotingsystem"], ["voting system", "tupvotingsystem"], ["device grid", "viewportgrid"], ["agent lights", "agentstatuslights"],
  ["status lights", "agentstatuslights"],
];

/** Real words that sit one slip away from a word we know, and must not be read as it. */
const REAL_WORDS = new Set(list("worst worse world word chart cheat plan plans store cover contract protect single spouse assume remove carrier decree rails fries fried fiend heath aware pride"));

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`]/g, "'")
    .replace(/\bcan't\b/g, "can not")
    .replace(/n't\b/g, " not")
    .replace(/\b(what|who|where|how|that|there|it|he)'s\b/g, "$1 is")
    .replace(/'s\b/g, "")
    .replace(/'re\b/g, " are")
    .replace(/'ve\b/g, " have")
    .replace(/'m\b/g, " am")
    .replace(/'/g, "")
    .replace(/\.(?=js\b)/g, "") // Next.js, node.js
    .replace(new RegExp("[^\\p{L}\\p{N}+#]+", "gu"), " ")
    .trim();

/* Names of projects and skills, each as one word. */
const projects = [...workProjects, ...sideProjects];
const oneWord = (name: string) => plain(name).replaceAll(" ", "");
const projectNames = new Map(projects.map((p) => [oneWord(p.title), p]));
projectNames.set("linktree", projectNames.get("linktreeclone")!);
projectNames.set("tsc", projectNames.get("luzontsc")!);

const allSkills = [...new Set([...skillGroups.flatMap((g) => g.skills.map((s) => s.name)), ...projects.flatMap((p) => p.stack)])];
const skillNames = new Map(allSkills.map((name) => [oneWord(name), name]));
for (const [other, known] of Object.entries({
  reactjs: "react", vuejs: "vue", nuxtjs: "nuxt", node: "nodejs", postgres: "postgresql", mongo: "mongodb", tailwind: "tailwindcss", ts: "typescript",
  js: "javascript", llm: "llms", nest: "nestjs", adonis: "adonisjs", gcp: "googlecloud", sass: "scss", html5: "html", css3: "css", grok: "grokbuild",
})) {
  const skill = skillNames.get(known);
  if (skill) skillNames.set(other, skill);
}

for (const name of [...projects.map((p) => p.title), ...allSkills]) {
  const words = plain(name);
  if (words.includes(" ")) PHRASES.push([words, oneWord(name)]);
}
PHRASES.sort((x, y) => y[0].length - x[0].length);

type Topic = {
  id: string;
  /** Any one of these, as a set of words that must all be there. */
  need: string[];
  /** Other words the question may have. Any word outside these, `need` and FILLER means no match. */
  allow: string;
  /** Matched against the words in order, for when order matters. `also` counts like `need`. */
  also?: RegExp;
  /** Never this topic when the words match it. */
  block?: RegExp;
  answer: string;
};

const SKILL_WORDS =
  "skill skills experience experienced with use used using uses know knows knowledge work worked working works built build make made create created project projects done " +
  "anything something familiar good proficient code coding write develop developed developing developer programming app apps application applications site sites website websites " +
  "framework frameworks language languages tool tools technology technologies tech stack stuff things expert expertise where development";
const PROJECT_WORDS =
  "project projects app application website site system tool role stack tech technology technologies built build make made use used using with how did work worked on does do " +
  "info information detail details describe explain about source code repo repository github link demo open see show view visit where can i is was it for";
const GEAR =
  "what which is are your his do does you use used using have got brand model size big many kind type on desk for he where can buy gear setup inside pc computer work that those";
const PC = `${GEAR} pc computer rig specs specification specifications build built parts part custom gaming`;

/** Asks for something to be made: "build me a site", "can you write a post". */
const BUILD_ME = /\b(build|make|develop|create|fix|write|design) (me|my|our|us)\b|\b(build|make|develop|write|design) .*\bfor (me|us|my|our)\b|\bcan you (build|make|develop|write|design) (a|an)\b/;
/** "What is React?" or "what is SEO?" asks what a thing is, not about Christian. */
const DEFINITION = /^what is (?:a |an )?(?!your |his |christian )\S+(?: \S+)?$/;
const CONCEPT = /^what is (?:(?:a|an) (?!your )\S+(?: \S+)?|seo|devops|ai|llms?|databases?|db|sql|frontend|backend|cloud|hosting|deployment|accessibility|wcag|design|ui|ux|ui ux|open source|source code|standing desk|repo|github|gpu|cpu|ram|ssd|psu|motherboard|os|rgb)$/;
/** "How do I build a PC?" wants a lesson. "How do I see your work?" wants the site. */
const HOW_TO = /^how (?:to|do i|do we|can i|can we|should i)\b/;
const SITE_ACTION = /\b(contact|reach|touch|email|message|call|hire|see|view|find|download|get|listen|play|buy|donate|support|send|follow|connect|read|ask|talk|chat|open)\b/;
const THIS_SITE = /\b(?:this|your|the) (?:website|site|portfolio|page)\b/;

const topic = (id: string, answer: string, need: string[], allow = "", more: Pick<Topic, "also" | "block"> = {}): Topic => ({ id, answer, need, allow, ...more });
const gear = (id: string, answer: string, need: string[], allow = GEAR) => topic(id, answer, need, allow, { block: BUILD_ME });

/** Checked in this order; the narrower topic comes first. */
const TOPICS: Topic[] = [
  topic("how-are-you", a.howAreYou, ["how are you", "how you doing", "how is going", "how are things", "what is up"], "doing today going it things up"),
  topic("help", a.help, ["help", "what can ask", "what can you do", "what should ask"], "help ask do answer should question questions here"),
  topic("name", a.name, ["your name", "his name", "full name", "name is", "nickname", "alias", "what is topzdev"], "name nickname alias handle online full called who first last"),
  // What he did as a freelancer. "Do you freelance?" is about hiring, below.
  topic(
    "freelance", a.freelancing,
    ["did freelance", "freelance experience", "freelancing experience", "about freelance", "about freelancing", "your freelancing", "freelance history", "previous freelance", "freelanced", "when freelance", "when freelancing"],
    "freelance freelancer freelancing freelanced work worked job jobs as experience before when developer frontend project projects history previous past",
  ),
  topic(
    "hire", a.hire,
    [
      "hire", "available", "availability", "open to work", "open work", "open opportunities", "open new", "open offers", "open offer", "looking job", "looking work", "looking new",
      "looking opportunities", "job offer", "offer job", "job for you", "opportunity", "opportunities", "recruit", "need developer", "we looking developer", "i looking developer",
      "we hiring", "i am hiring", "remote", "take projects", "accept projects", "accepting projects", "accept clients", "accepting clients", "commissions", "freelance", "freelancer",
    ],
    "hire hiring hired available availability open opportunity opportunities offer offers job jobs work working role roles position full time part remote hybrid onsite contract looking new " +
      "company team business like need interested are is accept accepting take taking opening openings vacancy project projects client clients commission commissions build make develop create design fix site website " +
      "app application web mobile faster freelance freelancer together developer now currently my our " + [...skillNames.keys()].join(" "),
    {
      also: new RegExp(
        `${BUILD_ME.source}|\\bwork (?:with (?:you|him|christian|us)|for us|together)\\b|^(?:i|we) (?:have|got) (?:a |an |some )?(?:\\w+ )?(?:project|job|work|offer|opportunity|opening|vacancy|position|role)|^(?:i|we) need (?:a |an )?(?:\\w+ )?(?:website|site|app)\\b`,
      ),
      // The other way round: someone who wants a job from Christian, or asks if he is hiring.
      block: /\b(?:give|offer) me\b|\bi (?:am )?(?:looking for (?:a )?(?:job|work)|available)\b|\bhire me\b|\b(?:job|work) for me\b|\b(?:do you|looking to) hire\b|\byou need\b|\bdo you have a job\b|\bare you looking (?:for )?(?:a |an )?(?:\w+ )?developer\b/,
    },
  ),
  topic(
    "rates", a.rates, ["rate", "rates", "salary", "pricing", "price", "charge", "fee", "fees", "how much cost", "how much for", "how much website", "how much site", "how much app"],
    "hourly monthly daily per hour expected expectation expectations asking rate rates salary price pricing cost charge fee fees much freelance project website app site hire build make my it",
  ),
  topic(
    "contact", a.contact,
    [
      "contact", "reach", "touch", "email", "phone number", "mobile number", "your number", "his number", "your mobile", "message you", "message him", "call you", "call him",
      "talk to you", "talk with you", "talk to christian", "connect", "chat with you", "chat with christian", "send message", "send you",
    ],
    "contact reach get touch message send email mail address phone number mobile call text talk speak chat connect where info information details best way ask need drop share",
  ),
  topic("open-source", a.openSource, ["open source", "source code", "repo", "repos", "repositories"], "open source code repo repos repositories github public see where project projects"),
  topic("github", a.github, ["github"], "github profile account page link where see find follow repo repos"),
  topic("linkedin", a.linkedin, ["linkedin"], "linkedin profile account page link where see find connect"),
  topic("instagram", a.instagram, ["instagram"], "instagram profile account page link where see find follow"),
  topic("facebook", a.facebook, ["facebook"], "facebook profile account page link where see find follow"),
  topic("socials", a.socials, ["social", "socials", "social media", "follow you", "follow him", "links"], "social socials media links link follow accounts account profiles profile where find"),
  topic("resume", a.resume, ["resume"], "resume download see get view send copy pdf where link updated latest need share drop"),
  topic(
    "testimonials", a.references,
    ["testimonial", "testimonials", "recommendation", "recommendations", "reference", "references", "reviews", "people say", "colleagues say", "others say", "coworkers say", "clients say", "they say"],
    "testimonial testimonials recommendation recommendations reference references review reviews feedback people colleagues others coworkers clients they say says said think from who",
    { block: /\bgive (?:me |us )?(?:a |an )?(?:recommendation|reference)|\b(?:can|will|could) you (?:recommend|give)\b|\bme a (?:recommendation|reference)\b/ },
  ),
  topic("capstone", a.capstone, ["capstone", "thesis"], "capstone thesis project school college university"),
  topic(
    "education", a.studies,
    ["education", "study", "studied", "school", "university", "college", "degree", "course", "graduate", "graduated", "student", "educational", "alma mater"],
    "where when study studied school university college degree course graduate graduated student tup technological philippines educational education background highest attainment alma mater take took finish finished go went attend attended from",
  ),
  topic(
    "awards", a.honors,
    ["award", "awards", "awarded", "achievement", "achievements", "accomplishment", "accomplishments", "certificate", "certificates", "certification", "certifications", "recognition", "recognitions", "honor", "honors"],
    "award awards awarded achievement achievements accomplishment accomplishments certificate certificates certification certifications recognition recognitions honor honors win won receive received get work school when anything",
  ),
  topic(
    "journey", a.journey,
    ["how start", "how started", "when start", "when started", "your story", "your journey", "career path", "your path", "how become", "how became", "how get into"],
    "how when start started begin journey story path career become became developer developing coding programming get into as webdev200",
    // "When can you start?" is a recruiter, and "how do I become a developer" wants advice.
    { block: /\b(?:can|do|should|will) (?:i|we)\b|\bhow to\b|\b(?:can|could|will|would) (?:you|he) start\b|^when (?:you|he) start\b|\bwe start\b/ },
  ),
  topic("work-projects", a.workOnly, [
    "work projects", "work project", "client projects", "client work", "professional projects", "company projects", "job projects", "projects webdev200", "build webdev200", "built webdev200",
  ], "work client professional company job project projects webdev200 see built build apps done"),
  topic(
    "experience", a.experience,
    [
      "experience", "experienced", "work history", "job history", "employment history", "previous", "past", "before", "did work", "have worked", "you worked", "where worked",
      "years", "career", "employment", "your background", "professional background", "how long", "been employed", "jobs",
    ],
    "experience experienced work working worked job jobs career history previous past before employment employed company companies professional years year many much long where since been developer development coding programming overall total background webdev200 as web software see",
    { block: /^(?:do you have |are there )?(?:any )?jobs\b/ },
  ),
  topic(
    "current-job", a.currentJob,
    [
      "job", "work where", "working where", "work for", "working for", "working on", "work at", "employer", "company", "occupation", "profession", "employed",
      "webdev200", "role", "position", "are you working",
    ],
    "job work works working where employer company role position current currently present now today day still webdev200 as title employed occupation profession living long since who",
    {
      also: /\bwhat (?:do|does) (?:you|he|christian(?: lugod)?)(?: currently)? do\b|^what is (?:your|his) work$/,
      // Past jobs, a visitor who wants one, and questions about the company itself.
      block: /\b(?:was|were)\b|\bfor (?:me|us)\b|\b(?:give|offer) me\b|\b(?:i|we) (?:work|apply|have|got|get|want|need)\b|\bwant (?:a|to)\b|\bget (?:a )?job\b|^(?:what|who|where) (?:is|does) (?:webdev200|your company|the company)\b/,
    },
  ),
  topic("location", a.location,
    ["where you", "where he", "where christian", "location", "based", "located", "where live", "where from", "where stay", "city", "country", "timezone", "in philippines", "in manila"],
    "where live lives living stay based located location from city country timezone currently now place philippines manila metro mandaluyong"),
  topic(
    "who", a.who,
    ["introduce", "describe yourself", "fullstack"],
    "who about yourself himself introduce bio background summary overview quick short brief briefly something describe person guy fullstack developer web this site website page",
    { also: /\babout (?:you|yourself|christian|him)\b|\bwho (?:are|is) (?:you|christian|he|lugod|topzdev|topz)\b|\bwho (?:you|he|christian) (?:are|is)$|^who is this$|^what is this (?:site|website|page)$/ },
  ),
  topic(
    "site", a.site,
    ["this site", "this website", "this portfolio", "this page", "3d", "threejs", "memoji", "avatar"],
    "this site website portfolio page built build made make makes create created designed who with use used using uses tech stack technology technologies tools framework frameworks language powered run runs running code coded 3d desk threejs nextjs react home scene memoji avatar model head it work",
    // Word order tells "how was your website built" from "what websites have you built".
    { also: /\bhow\b.*\b(?:build|built|make|made|create|created|code|coded)\b.*\b(?:this|your|the) (?:website|site|portfolio|page)\b|\bhow (?:was|is) (?:this|your|the) (?:website|site|portfolio|page)\b|\b(?:this|your|the) (?:website|site|portfolio) (?:is |was )?(?:built|made|coded|created)\b|\bwho (?:made|built|created|coded|designed) (?:this|the) (?:website|site|portfolio|page)\b/ },
  ),
  topic(
    "hobby-projects", a.hobbyProjects,
    ["hobby projects", "hobby project", "side projects", "side project", "personal projects", "personal project", "fun projects", "build fun", "built fun", "own projects"],
    "hobby side personal fun own project projects see built build made make apps outside work",
  ),
  topic(
    "projects", a.projects,
    [
      "projects", "project", "portfolio", "what built", "what build", "what made", "what created", "what developed", "what apps", "show work", "see work", "your work",
      "apps made", "apps built", "websites built", "built anything", "sample work", "work samples", "what done",
    ],
    "project projects portfolio built build made make created create apps app websites website sites site systems work worked see view things thing stuff developed develop done ever where other sample samples",
    { block: /\b(?:i|we) (?:have|got|need)\b|\bfor you\b/ },
  ),
  topic("speed", a.speed, ["faster", "speed up", "how load", "optimize site", "optimize website", "optimize desk"],
    "make made the 3d site website desk load loads loading faster phones phone mobile speed up heavy this time improve improved optimize optimized"),
  topic("blog", a.blog(posts), ["blog", "blogs", "article", "articles", "posts", "blog post", "you write", "written"],
    "blog blogs article articles post posts write writes writing written wrote read latest recent new see where", { block: BUILD_ME }),
  topic("ai", a.ai, ["ai", "llms"], "ai llm llms use using used work works working tool tools experience code coding write assistant agents agent build built products product"),
  topic("frontend", a.frontend, ["frontend"], `${SKILL_WORDS} frontend`),
  topic("backend", a.backend, ["backend"], `${SKILL_WORDS} backend server`),
  topic("databases", a.databases, ["database", "databases", "db", "sql"], `${SKILL_WORDS} database databases db sql`),
  topic(
    "mobile", a.mobile,
    ["mobile apps", "mobile app", "mobile development", "mobile developer", "mobile experience", "mobile skills", "android apps", "android app", "ios apps", "ios app", "android development", "ios development"],
    `${SKILL_WORDS} mobile android ios`,
    {
      also: /\b(?:can|do|know) (?:you )?(?:do |make |build |develop )?(?:android|ios)\b/,
      // Questions about his phone are not about the apps he builds.
      block: /\b(?:use|uses|have) (?:an? )?(?:android|ios|mobile)\b(?! (?:dev|experience|skill))|\bapps? (?:do|does) (?:you|he) use\b/,
    },
  ),
  topic("design", a.design, ["design", "designer", "designs", "ui", "ux"], `${SKILL_WORDS} design designer designs ui ux`),
  topic("cloud", a.cloud, ["cloud", "devops", "deploy", "deployment", "hosting"], `${SKILL_WORDS} cloud devops deploy deployment hosting`),
  topic("accessibility", a.accessibility, ["accessibility", "accessible", "wcag"], `${SKILL_WORDS} accessibility accessible wcag`),
  topic("seo", a.seo, ["seo", "performance"], `${SKILL_WORDS} seo performance`),
  topic(
    "skills", a.skills,
    [
      "skill", "skills", "stack", "technologies", "technology", "tech", "tools", "languages", "programming language", "language use", "frameworks", "framework",
      "expertise", "specialize", "specialise", "specialty", "what know", "what good at", "what good in", "what skilled", "what can code", "what use build",
    ],
    `${SKILL_WORDS} main primary core best top strongest preferred at programming specialize specialise specialty fullstack`,
    { block: /\bhow good\b|\bknow about\b|\bthe (?:stack|tech)\b|\bwas\b|\bdid (?:you|he) use\b/ },
  ),

  gear("echo", a.echo, ["alexa", "echo", "smart speaker"], `${GEAR} alexa echo dot smart speaker`),
  gear("phone", a.phoneGear, ["phone", "iphone"], `${GEAR} phone iphone`),
  gear("monitors", a.monitors, ["monitor", "monitors", "screen", "screens", "display", "displays"], `${GEAR} monitor monitors screen screens display displays`),
  gear("keyboard", a.keyboard, ["keyboard", "keychron"], `${GEAR} keyboard keychron`),
  gear("mouse", a.mouse, ["mouse"], `${GEAR} mouse`),
  gear("mousepad", a.mousepad, ["mousepad"], `${GEAR} mousepad`),
  gear("chair", a.chair, ["chair"], `${GEAR} chair`),
  gear("desk-frame", a.deskItself, ["standing desk", "desk frame", "what desk do", "which desk", "table top", "desk brand", "desk model"], `${GEAR} standing desk frame table top`),
  gear("speakers", a.speakers, ["speaker", "speakers"], `${GEAR} speaker speakers`),
  gear("headset", a.headset, ["headset", "headphone", "headphones", "earphones", "earbuds"], `${GEAR} headset headphone headphones earphones earbuds`),
  gear("gamepad", a.gamepad, ["gamepad", "controller"], `${GEAR} gamepad controller game gaming`),
  gear("cameras", a.cameras, ["camera", "cameras", "webcam"], `${GEAR} camera cameras webcam`),
  gear("lights", a.lights, ["lights", "light strip", "rgb"], `${GEAR} lights light strip rgb behind`),
  gear("laptop", a.laptop, ["laptop", "macbook"], `${GEAR} laptop macbook`),
  gear("cpu", a.cpu, ["cpu", "processor"], `${PC} cpu processor`),
  gear("gpu", a.gpu, ["gpu"], `${PC} gpu`),
  gear("motherboard", a.motherboard, ["motherboard", "mobo"], `${PC} motherboard mobo`),
  topic("ram", a.memory, ["ram", "memory"], `${PC} ram memory much`, { block: /\bhow much (?:is|are|did)\b|\b(build|make) me\b/ }),
  gear("storage", a.storage, ["storage", "ssd", "hdd", "harddrive"], `${PC} storage ssd hdd harddrive`),
  gear("pc-case", a.pcCase, ["pc case", "computer case"], `${PC} case`),
  gear("cooling", a.cooling, ["cooling", "cooler", "pc fans", "computer fans", "what fans", "which fans"], `${PC} cooling cooler fans`),
  gear("psu", a.psu, ["psu"], `${PC} psu`),
  gear("os", a.os, ["os", "windows"], `${PC} os windows run runs`),
  gear("pc", a.pcSetup, ["pc", "computer", "rig", "specs"], PC),
  topic("desk", a.deskSetup, ["desk", "setup", "gear", "peripherals", "equipment", "workstation"],
    "desk setup gear peripherals equipment workstation hardware use using used work home office things stuff specs specifications", { block: BUILD_ME }),

  topic("mini-games", a.miniGames, ["minigames", "games here", "game here", "games site", "games website", "can play", "games desk"], "minigames games game play here site this website desk there"),
  topic("gaming", a.gaming, ["game", "games", "gaming", "gamer", "do you play"], "game games gaming gamer play playing plays like love favorite favourite video"),
  topic("music", a.music, ["music", "song", "songs", "playlist", "artist", "artists", "band", "bands", "listen", "listening", "genre"],
    "music song songs playlist artist artists band bands genre listen listening favorite favourite like love play playing hear enjoy who into"),
  topic("books", a.reading, ["book", "books", "reading", "you read", "verse", "verses", "bible"], "book books reading read favorite favourite current currently verse verses bible like"),
  topic("coffee", a.coffee, ["coffee", "kofi", "donate", "donation", "support you", "support him", "tip you"],
    "coffee kofi donate donation support tip buy send favorite favourite drink like where", { block: /\b(?:can|will|would|do) you (?:give|donate|support|sponsor)\b/ }),
  topic("travel", a.travel, ["travel", "traveling", "travelling", "traveled", "travelled", "trip", "trips", "outdoors", "where have been"],
    "travel traveling travelling traveled travelled trip trips outdoors where been like love favorite place places visit visited go next enjoy",
    { block: /\b(?:can|will|would|could) (?:you|he) travel\b/ }),
  topic("hobbies", a.offWork, ["motorcycle", "motorcycles", "motorbike", "3d printing", "3d printer", "hobby", "hobbies", "free time", "spare time", "fun", "outside work", "interests", "like to do", "love to do", "enjoy doing", "when not"],
    "motorcycle motorcycles motorbike ride riding 3d printing printer have own hobby hobbies interest interests free time spare fun outside work like love enjoy doing when not working other", { block: /\bfun (?:at|to)\b/ }),
];

/* Typos. Only slips a hand really makes are read as a known word. */
const KNOWN = new Set([
  ...FILLER,
  ...TOPICS.flatMap((t) => list(`${t.need.join(" ")} ${t.allow}`)),
  ...PHRASES.flatMap(([words]) => list(words)),
  ...projectNames.keys(),
  ...skillNames.keys(),
  ...list("hello thanks thank morning afternoon evening goodbye salamat awesome great perfect appreciated amazing there who when bot robot human real person talking chatting"),
]);
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const nextKeys = (x: string, y: string) => {
  const at = (key: string) => {
    const row = KEY_ROWS.findIndex((keys) => keys.includes(key));
    return row < 0 ? null : [row, KEY_ROWS[row].indexOf(key) + row * 0.5];
  };
  const [p, q] = [at(x), at(y)];
  return !!p && !!q && Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1;
};

function isSlip(typed: string, word: string): boolean {
  let i = 0;
  while (i < typed.length && typed[i] === word[i]) i++;
  const swapped = typed.length === word.length && typed[i] === word[i + 1] && typed[i + 1] === word[i] && typed.slice(i + 2) === word.slice(i + 2);
  if (swapped) return true;
  if (i === 0) return false; // the first letter is rarely the slip
  const doubled = (text: string) => text[i] === text[i - 1] || text[i] === text[i + 1];
  if (typed.length === word.length) {
    return typed.slice(i + 1) === word.slice(i + 1) && typed.length >= 5 && (typed.length >= 8 || nextKeys(typed[i], word[i]));
  }
  if (typed.length === word.length - 1) return typed.slice(i) === word.slice(i + 1) && (typed.length >= 5 || doubled(word));
  if (typed.length === word.length + 1) return typed.slice(i + 1) === word.slice(i) && (typed.length >= 6 || doubled(typed));
  return false;
}

function fix(word: string): string {
  if (word.length < 4 || KNOWN.has(word) || REAL_WORDS.has(word) || /\d/.test(word)) return word;
  const close = [...KNOWN].filter((known) => isSlip(word, known));
  return close.length === 1 ? close[0] : word;
}

function words(message: string): string[] {
  const typed = list(plain(message))
    .filter((word) => !POLITE.has(word))
    .flatMap((word) => list(SLANG[word] ?? word));
  let text = ` ${typed.map(fix).join(" ")} `;
  for (const [from, to] of PHRASES) text = text.replaceAll(` ${from} `, ` ${to} `);
  return list(text);
}

const HELLO = /^(?:(?:hi|hii+|hello|helo|hey|heya|hiya|yo|kumusta|good (?:morning|afternoon|evening|day))(?: there| christian| bot)?(?: |$))+/;
const BYE = /^(?:(?:ok|okay|thanks|thank you|alright) )*(?:bye|goodbye|bye bye|see you|see ya|good night)(?: (?:for now|later|then|christian|thanks|thank you))*$/;
const ACK = /^(?:(?:ok|okay|cool|great|awesome|nice|perfect|amazing|wow|got it|noted|thanks|thank you|salamat|so much|very much|a lot|much|appreciated) ?)+$/;
const BOT = /^(?:(?:so|but) )?(?:(?:are|r) you (?:a |an )?(?:real )?(?:bot|robot|ai|human|real|person|chatbot|chatgpt|claude|gemini)(?: (?:bot|person|human|assistant|or (?:a |an )?(?:bot|human|ai|real person)))?|is this (?:a |an )?(?:real )?(?:bot|robot|ai|human|real person|person)|am i (?:talking|chatting|speaking) (?:to|with) (?:a |an )?(?:real )?(?:bot|robot|ai|human|person|christian)|(?:what|which) (?:ai|llm|llms|model|bot) (?:are you|is this)|what are you)$/;
/** A real name or client behind a work project: withheld, and said so. */
const CLIENT_NAME = /\bclients? (?:real |actual )?names?\b|\b(?:names? of|who (?:is|are|was|were)) (?:the |your |his |this |that )?clients?\b|\b(?:real|actual) names? (?:of|for|behind) .*(?:project|client|company|app|site|portal|tool|assistant|ecommerce|commerce|store|shop)\b|(?:project|client|company|portal|tool|assistant|ecommerce|commerce|store|shop) (?:real|actual) names?\b/;
// words() joins a full project title into one word, so every space here is optional.
const WORK_TITLE = "(?:healthcare ?(?:ai ?)?assistant|(?:video ?)?job ?portal|(?:blank ?)?shirt ?(?:ecommerce|store|shop)|employee ?(?:management ?)?tool)";
/** The same, asked about one work project by its title, or about the hidden names. */
const WHOSE_PROJECT = new RegExp(
  `\\bproject names?\\b|\\bnames? of (?:the |your |this |that )?${WORK_TITLE}\\b|\\b${WORK_TITLE} called\\b|\\b(?:which|what) (?:company|client) (?:is|was) .*${WORK_TITLE} for\\b|\\b(?:who|which (?:company|client)|what (?:company|client)) (?:did|do) .*(?:build|make|develop) .*${WORK_TITLE} for\\b`,
);
const NAME_ONLY = new Set(["christian", "lugod", "topzdev", "topz"]);
/** Topics a "how do I …" question can still mean. */
const HOW_DO_I = new Set(["contact", "hire", "rates", "resume", "music", "mini-games", "coffee", "socials", "github", "linkedin", "instagram", "facebook"]);

function about(tokens: string[]): ReadyAnswer | null {
  if (!tokens.length || tokens.length > 16) return null;
  const text = tokens.join(" ");
  if (BOT.test(text)) return { id: "bot", answer: a.bot };
  if (CLIENT_NAME.test(text) || WHOSE_PROJECT.test(text)) return { id: "nda", answer: a.nda };
  if (tokens.every((t) => NAME_ONLY.has(t))) return { id: "who", answer: a.who };
  if (/^(?:i|we) (?:can|will|could)\b/.test(text)) return null; // the visitor's own offer
  const lesson = HOW_TO.test(text) && !SITE_ACTION.test(text);

  const has = new Set(tokens);
  const only = (...allowed: string[]) => {
    const known = new Set([...FILLER, ...allowed.flatMap(list)]);
    return tokens.every((t) => known.has(t));
  };

  // A project or a skill asked by name. Two names at once ("React or Vue?") are not for a ready answer.
  const named = tokens.filter((t) => projectNames.has(t));
  const skillWords = tokens.filter((t) => skillNames.has(t));
  const skills = [...new Set(skillWords.map((t) => skillNames.get(t)!))];
  if (!lesson && !BUILD_ME.test(text)) {
    const found = new Set(named.map((t) => projectNames.get(t)!));
    const project = found.size === 1 ? [...found][0] : null;
    // "Your Linktree" asks for a page of links, not for the Linktree Clone.
    const theirOwn = /\b(?:your|his|have|have a) linktree\b/.test(text);
    if (project && !theirOwn && only(PROJECT_WORDS, named.join(" "), skillWords.join(" "))) {
      const asked = (words: string) => list(words).some((w) => has.has(w));
      const answer = a.projectAnswer(project, {
        source: asked("source code repo repository github"),
        demo: asked("demo link visit"),
        stack: asked("stack tech technology technologies built use used using with"),
      });
      return { id: `project:${project.id}`, answer };
    }
    if (!named.length && skills.length === 1 && !DEFINITION.test(text) && !/\bhow (good|much|many|long)\b/.test(text)) {
      // "Is your website built with Vue?" is about this site, not about where else Vue was used.
      if (THIS_SITE.test(text)) return only(SKILL_WORDS, skillWords.join(" "), "this") ? { id: "site", answer: a.site } : null;
      if (only(SKILL_WORDS, skillWords.join(" "))) {
        // "Do you use LLMs?" has the answer about AI.
        if (skills[0] === "LLMs") return { id: "ai", answer: a.ai };
        return { id: `skill:${skills[0]}`, answer: a.skillAnswer(skills[0]) };
      }
    }
  }

  const match = TOPICS.find(
    (t) =>
      only(t.allow, t.need.join(" ")) &&
      !t.block?.test(text) &&
      (t.also?.test(text) || t.need.some((set) => list(set).every((w) => has.has(w)))),
  );
  if (!match || (lesson && !HOW_DO_I.has(match.id))) return null;
  if (CONCEPT.test(text)) return null;
  return { id: match.id, answer: match.answer };
}

/** The ready answer to this question, or null when there is none we are sure of. */
export function matchQuestion(message: string): ReadyAnswer | null {
  if (message.length > 160) return null;
  let text = words(message).join(" ");
  if (ACK.test(text)) return { id: "thanks", answer: a.thanks };
  if (BYE.test(text)) return { id: "bye", answer: a.bye };

  const greeted = HELLO.test(text);
  text = text.replace(HELLO, "").replace(/^(?:please |thanks |thank you )+|(?: please| thanks| thank you)+$/g, "");
  if (!text || text === "please") return greeted ? { id: "greeting", answer: a.greeting } : null;
  return about(list(text));
}
