/** Tasks that suit common resolutions. They are used when Claude isn't set up
 * or doesn't answer, so a week never arrives empty. The first topic that
 * matches wins, so "Write a book" has to meet writing before reading. */

const topics = [
  {
    words: /\b(bible|scriptures?|devotion(al)?s?|verses?)\b/i,
    ideas: [
      "Read one chapter and write down the line that stays with you",
      "Choose one verse and learn it by heart by Sunday",
      "Read one psalm each morning before you pick up your phone",
      "Spend ten minutes with one passage and pray about it",
      "Tell someone what you've been reading in the Bible",
      "Read the same short passage three days in a row",
    ],
  },
  {
    words: /\b(pray(er|ing)?|god|church|faith|spiritual(ly)?|worship)\b/i,
    ideas: [
      "Pray for ten minutes before you start three of your days",
      "Write down three things to pray about, and come back to them on Sunday",
      "Pray for one person by name each day",
      "Take one walk this week just to pray",
      "Ask a friend how you can pray for them",
      "Write down one prayer that has been answered",
    ],
  },
  {
    words:
      /\b(writ(e|ing)|journal(ing)?|blog|paint(ing)?|draw(ing)?|art|music|sing(ing)?|guitar|piano|creat(e|ing|ive)|content|photograph(y|s)?|podcast|video)\b/i,
    ideas: [
      "Make something for 20 minutes on two days, without fixing it",
      "Finish one small piece, even if it's rough",
      "Show one person something you made",
      "Write down five ideas you'd like to try",
      "Go back to something unfinished and give it 20 minutes",
      "Set out everything you need the night before",
    ],
  },
  {
    words: /\b(read(ing)?|books?|novels?)\b/i,
    ideas: [
      "Read for 20 minutes on three evenings",
      "Finish the next two chapters of your book",
      "Swap one evening of scrolling for reading",
      "Write down one idea worth keeping from your reading",
      "Carry your book with you and read in one waiting moment",
      "Pick the next book on your list",
      "Tell a friend about what you're reading",
    ],
  },
  {
    words:
      /\b(run(s|ning)?|jog(ging)?|gym|exercis(e|ing)|work ?outs?|walk(s|ing)?|fit(ness)?|marathon|swim(ming)?|cycl(e|ing)|yoga|kilomet(er|re)s?|\d+ ?km|steps|muscle)\b/i,
    ideas: [
      "Move for 20 minutes on three days, at a pace you can talk at",
      "Lay out your clothes the night before one session",
      "Put two sessions in your calendar as if they were meetings",
      "Go once with a friend",
      "Stretch for five minutes after each session",
      "Write down how you felt after each session",
      "Try one new route or exercise",
    ],
  },
  {
    words: /\b(water|hydrat(e|ed|ion))\b/i,
    ideas: [
      "Drink a glass of water when you wake up each day",
      "Keep a bottle of water within reach on every workday",
      "Swap one sweet drink a day for water",
      "Have a glass of water with every meal",
      "Refill your bottle before you leave home",
    ],
  },
  {
    words:
      /\b(eat(ing)?|food|diet|healthy|healthier|health|weight|sugar|cook(ing)?|meals?|vegetables?|fruits?)\b/i,
    ideas: [
      "Cook at home on three evenings",
      "Add a vegetable to one meal each day",
      "Plan four dinners before you go shopping",
      "Try one new healthy recipe",
      "Prepare tomorrow's lunch on two evenings",
    ],
  },
  {
    words:
      /\b(sav(e|ing|ings)|money|budget(ing)?|debts?|invest(ing|ments?)?|financ(e|es|ial|ially)|spend(ing)?|rent|loans?)\b/i,
    ideas: [
      "Write down everything you spend for seven days",
      "Move a small amount into savings on payday",
      "Cancel one payment you no longer use",
      "Set a limit for one thing you often buy, and keep to it",
      "Take 15 minutes to look at where your money went last month",
      "Have two days where you spend nothing",
    ],
  },
  {
    words:
      /\b(learn(ing)?|stud(y|ies|ying)|courses?|skills?|language|cod(e|ing)|program(ming)?|degree|exams?|school|class(es)?|certificat(e|ion))\b/i,
    ideas: [
      "Study for 25 minutes on three days",
      "Finish one lesson, and explain it in your own words",
      "Practise what you learned last for 15 minutes",
      "Write down the one thing you find hardest, then look it up",
      "Use what you're learning once in real life",
      "Go over your notes on Friday",
    ],
  },
  {
    words:
      /\b(jobs?|work|business|career|promotion|clients?|customers?|start ?up|compan(y|ies)|shop|sell(ing)?|brand|launch)\b/i,
    ideas: [
      "Choose the one piece of work that matters most and give it a quiet hour",
      "Contact one person who could help you move forward",
      "Finish one thing you've been putting off at work",
      "Write down three things that went well this week",
      "Spend 30 minutes improving one thing people already see",
      "Ask one person for honest feedback",
    ],
  },
  {
    words:
      /\b(famil(y|ies)|friends?|friendships?|mum|mom|dad|mother|father|parents?|kids|children|son|daughter|husband|wife|marriage|partner|relationships?|call)\b/i,
    ideas: [
      "Call one person you've been meaning to call",
      "Plan one meal together with no phones",
      "Send a message that says exactly what you appreciate",
      "Ask someone a question, and just listen",
      "Put one date with someone you love in the calendar",
      "Write a short note to someone who has helped you",
    ],
  },
  {
    words:
      /\b(sleep|rest(ing)?|calm|stress|anxi(ety|ous)|mental|therapy|social media|phone|screen(s| time)?|scroll(ing)?|boundaries|self[- ]care)\b/i,
    ideas: [
      "Put your phone in another room for one hour each evening",
      "Go to bed 30 minutes earlier on three nights",
      "Keep one evening free with nothing planned",
      "Take a ten minute walk without your phone",
      "Say no to one thing you don't have room for",
      "Write down what drained you and what helped",
    ],
  },
];

const anyTopic = [
  "Write down the smallest next step, and do it",
  "Give it 20 minutes on one day this week",
  "Put a time for it in your calendar",
  "Tell someone you trust how it's going",
  "Remove one thing that gets in your way",
  "Look back at last week and write down what helped",
  "Do the part you've been avoiding for ten minutes",
  "Decide what done looks like by Sunday",
];

/**
 * One unused idea for each entry in `plan`, which names resolutions by their
 * index and may name one more than once.
 */
export function pickIdeas({ items, plan, week, used }) {
  const taken = new Set(used);
  // Once every idea has been used, the week decides where to start again.
  const turn = Math.floor(Date.parse(week) / (7 * 24 * 60 * 60 * 1000));

  return plan.map((index) => {
    const topic = topics.find(({ words }) => words.test(items[index]));
    const pool = [...(topic?.ideas ?? []), ...anyTopic];
    const title =
      pool.find((idea) => !taken.has(idea)) ?? pool[turn % pool.length];

    taken.add(title);
    return { index, title };
  });
}
