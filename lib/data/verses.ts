/** What I read: a verse or a quote. Each opening of a book shows another one. */
export type Passage = { text: string; source: string; theme?: string; note?: string };

const [CRAFT, WISDOM, PERSEVERANCE, REST] = ["Craftsmanship and Code Quality", "Wisdom and Debugging", "Perseverance and Crunch Time", "Rest and Avoiding Burnout"];
const GREENE = "Robert Greene, Mastery (2012)";

/** The verses are from the English Standard Version. The quotes were each checked on at least two pages about the book. */
export const passages: Record<"bible" | "mastery", Passage[]> = {
  bible: [
    { theme: CRAFT, source: "Colossians 3:23–24 (ESV)", text: "Whatever you do, work heartily, as for the Lord and not for men, knowing that from the Lord you will receive the inheritance as your reward.", note: "A reminder to write clean, maintainable code even when no one is reviewing your pull requests." },
    { theme: CRAFT, source: "Proverbs 22:29 (ESV)", text: "Do you see a man skillful in his work? He will stand before kings; he will not stand before obscure men.", note: "Highlights the long-term value of mastering your tools, architecture, and craft." },
    { theme: CRAFT, source: "Exodus 35:31–32 (ESV)", text: "And he has filled him with the Spirit of God, with skill, with intelligence, with knowledge, and with all craftsmanship, to devise artistic designs...", note: "Reflects how technical skill, logic, and creative design are forms of craftsmanship." },
    { theme: WISDOM, source: "James 1:5 (ESV)", text: "If any of you lacks wisdom, let him ask God, who gives generously to all without reproach, and it will be given him.", note: "Ideal when stuck on a difficult architectural decision or a stubborn production bug." },
    { theme: WISDOM, source: "Proverbs 16:3 (ESV)", text: "Commit your work to the Lord, and your plans will be established.", note: "Grounds project planning, roadmaps, and system design before diving into implementation." },
    { theme: WISDOM, source: "Proverbs 18:13 (ESV)", text: "If one gives an answer before he hears, it is his folly and shame.", note: "A classic parallel to understanding the root cause or reading the full documentation before jumping to a fix." },
    { theme: PERSEVERANCE, source: "Galatians 6:9 (ESV)", text: "And let us not grow weary of doing good, for in due season we will reap, if we do not give up.", note: "Encouragement during long refactorings, migrations, or slow debugging sessions." },
    { theme: PERSEVERANCE, source: "Philippians 4:6 (ESV)", text: "Do not be anxious about anything, but in everything by prayer and supplication with thanksgiving let your requests be made known to God.", note: "Helpful during stressful deployments, outages, or tight deadlines." },
    { theme: PERSEVERANCE, source: "1 Corinthians 14:33 (ESV)", text: "For God is not a God of confusion but of peace.", note: "A fitting verse when untangling messy legacy code or chaotic systems." },
    { theme: REST, source: "Psalm 127:1–2 (ESV)", text: "Unless the Lord builds the house, those who build it labor in vain... It is in vain that you rise up early and go late to rest, eating the bread of anxious toil; for he gives to his beloved sleep.", note: "Directly warns against overworking late into the night out of anxiety." },
    { theme: REST, source: "Matthew 11:28 (ESV)", text: "Come to me, all who labor and are heavy laden, and I will give you rest.", note: "A reminder to step away from the keyboard and recharge." },
  ],
  mastery: [
    { source: GREENE, text: "The future belongs to those who learn more skills and combine them in creative ways." },
    { source: GREENE, text: "Repeated failure will toughen your spirit and show you with absolute clarity how things must be done." },
    { source: GREENE, text: "The time that leads to mastery is dependent on the intensity of our focus." },
    { source: GREENE, text: "Mastery is not a function of genius or talent. It is a function of time and intense focus applied to a particular field of knowledge." },
    { source: GREENE, text: "In order to master a field, you must love the subject and feel a profound connection to it. Your interest must transcend the field itself and border on the religious." },
    { source: GREENE, text: "Do not envy those who seem to be naturally gifted; it is often a curse, as such types rarely learn the value of diligence and focus, and they pay for this later in life." },
  ],
};
