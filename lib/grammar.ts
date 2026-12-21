// Contenu de la page Grammar use : groupes de temps, temps, usages et stories.
// Les stories suivent toutes Ibrahim, venu de Djibouti, qui vit aux États-Unis.
// Les final conversations sont écrites plus tard par Claude (table Convex
// `conversations`), à partir des 4 stories précédentes et des takeaways.

export type Use = { title: string; examples: string[] }

export type Story = {
  slug: string
  title: string
  context: string
  paragraphs: string[]
}

export type Item =
  | { kind: "story"; story: Story }
  | { kind: "final"; slug: string; title: string; covers: string[] }

export type Tense = {
  slug: string
  title: string
  summary: string
  uses?: Use[]
  items?: Item[]
}

export type Group = {
  slug: string
  title: string
  summary: string
  tenses: Tense[]
}

const simplePresentStories: Story[] = [
  {
    slug: "what-do-you-do",
    title: "What do you do?",
    context: "At a barbecue, a guy asks Ibrahim what he does for a living.",
    paragraphs: [
      "Honestly? A little bit of everything.",
      "Most days I drive for delivery apps. I pick up orders and drop them off. It depends on the day, but I do around twenty deliveries.",
      "Some weeks I work at a warehouse. I load trucks and scan boxes. The shift starts at five in the morning, so it's tough, but it pays better.",
      "And sometimes I do home care. I help an older man, Mr. Collins. I make him breakfast, I make sure he takes his meds, and we watch the game together. He talks a lot, so it's good practice for my English.",
      "My English isn't perfect yet, but I'm working on it. If I don't understand something, I just ask. People usually don't mind.",
      "What about you?",
    ],
  },
  {
    slug: "where-are-you-from",
    title: "Where are you from?",
    context: "A coworker at the warehouse asks Ibrahim where he's from.",
    paragraphs: [
      "I'm from Djibouti.",
      "Yeah, most people here don't know where it is. It's a tiny country in East Africa, right next to Ethiopia and Somalia, on the Red Sea.",
      "We speak French and Arabic, and most people also speak Somali or Afar. That's why my English sounds a little French sometimes.",
      "The weather? It's hot. Like, really hot. In the summer, it goes over 100 degrees almost every day. So when people here complain about the heat, I just laugh.",
      "My family still lives there. I call my mom every Sunday, and she always asks the same thing: \"Are you eating well?\"",
      "I miss the food the most. Nobody here makes rice like my mom.",
    ],
  },
  {
    slug: "what-do-you-do-for-fun",
    title: "What do you do for fun?",
    context: "Mr. Collins asks Ibrahim what he does on his days off.",
    paragraphs: [
      "Soccer, mostly. Every Sunday morning, I play with some guys from work and a few friends from back home. We meet at a park near my place.",
      "Nobody's a pro, but everybody takes it really seriously. If you miss an easy pass, you hear about it all week.",
      "When I don't play, I play FIFA. My cousin lives in Ohio, so we play online almost every night. He always picks Real Madrid, and he always loses. Well, almost always.",
      "It sounds silly, but it helps me relax. After ten hours in the car, I don't want to think. I just want to score some goals.",
      "Do you watch soccer, Mr. Collins?",
    ],
  },
  {
    slug: "how-do-you-get-to-work",
    title: "How do you get to work?",
    context:
      "A neighbor sees Ibrahim leave at four in the morning and asks about his commute.",
    paragraphs: [
      "It depends on the job. For deliveries, I just use my car. I turn on the app, and it tells me where to go.",
      "The warehouse is different. My shift starts at five, so I leave around four fifteen. The first bus doesn't come until five thirty, so I drive. It takes about twenty minutes when the roads are empty.",
      "Parking is the worst part. The lot fills up fast, so if you get there after a quarter to five, you park way in the back and walk.",
      "On home care days, it's easy. Mr. Collins lives ten minutes from me. I stop for coffee on the way, and I'm there by eight.",
      "Gas costs a lot, though. That's the part I hate.",
    ],
  },
  {
    slug: "sorry-can-you-say-that-again",
    title: "Sorry, can you say that again?",
    context:
      "A new guy at the warehouse is still learning English. He asks Ibrahim how he deals with it.",
    paragraphs: [
      "Honestly, it happens to me every day. Someone talks too fast, and I don't catch it.",
      "So here's what I do. I don't pretend. If I don't understand, I say, \"Sorry, can you say that again?\" If they still go too fast, I say, \"Can you slow down a little?\" Nobody gets mad. Most people actually like it when you ask.",
      "When there's a word I don't know, I just ask what it means. \"Sorry, what does that mean?\" Easy.",
      "On the phone, it's harder, so I repeat what they say. \"So you mean the package goes to the back door?\" That way, they know I get it, or they fix it.",
      "The worst thing you can do is say \"yeah, yeah\" when you don't get it. Trust me, I know.",
    ],
  },
  {
    slug: "explaining-a-problem",
    title: "Explaining a problem",
    context:
      "Ibrahim's phone stops charging, and he needs it for work. He goes to a repair shop.",
    paragraphs: [
      "Hi. So, I have a problem with my phone. It doesn't charge anymore.",
      "When I plug it in, nothing happens. Sometimes it works if I hold the cable a certain way, but then it stops again. I don't think it's the cable, because it works fine with my roommate's phone.",
      "The battery also dies really fast. By noon, it's down to ten percent.",
      "The thing is, I need it for work. I do deliveries, so without my phone, I can't work at all.",
      "How long does it take to fix? And how much does it cost, more or less?",
    ],
  },
  {
    slug: "giving-directions",
    title: "Giving directions",
    context:
      "At a gas station, a woman asks Ibrahim how to get to the hospital.",
    paragraphs: [
      "The hospital? Sure, it's not far.",
      "So you get back on this road and go straight for about two miles. You pass a big church on your left, and right after that, there's a light. You take a right at the light.",
      "Then you stay on that road until you see a big supermarket. The hospital is right across from it. You can't miss it.",
      "If you get to the highway, you're too far. Just turn around.",
      "It takes like ten minutes. I hope everything's okay.",
    ],
  },
  {
    slug: "explaining-how-something-works",
    title: "Explaining how something works",
    context:
      "A new guy starts at the warehouse. Ibrahim shows him how the scanner works.",
    paragraphs: [
      "Okay, so this is the scanner. It looks complicated, but it's easy.",
      "You press this yellow button, and a red light comes on. You point it at the barcode, and it beeps. One beep means it's good. Two beeps means there's a problem, so you put the box on that table over there and tell the supervisor.",
      "The screen tells you where the box goes. See? Dock 3. So you take it to dock 3.",
      "When the battery gets low, the screen turns orange. You swap it at the charging station by the door.",
      "They want about a hundred boxes an hour, but don't stress about it the first week. Nobody expects you to be fast right away.",
      "Any questions?",
    ],
  },
]

const story = (slug: string): Item => {
  const s = simplePresentStories.find((x) => x.slug === slug)
  if (!s) throw new Error(`Unknown story ${slug}`)
  return { kind: "story", story: s }
}

export const groups: Group[] = [
  {
    slug: "present",
    title: "Present",
    summary: "The four present tenses, and when to use each one.",
    tenses: [
      {
        slug: "simple-present",
        title: "Simple present",
        summary: "Facts, habits, feelings, schedules, directions, stories.",
        uses: [
          {
            title: "Habits and routines",
            examples: ["I go to the gym twice a week."],
          },
          {
            title: "Feelings, opinions and how things are",
            examples: ["I need a coffee.", "This place looks nice."],
          },
          {
            title: "Facts: how things work",
            examples: ["The store doesn't take cards.", "Water boils at 100°C."],
          },
          {
            title: "Timetables and schedules",
            examples: ["My train leaves at 7:40.", "The store opens at nine."],
          },
          {
            title: "Directions and instructions",
            examples: ["You go straight and take a left."],
          },
          {
            title: "The future after if, when, as soon as",
            examples: ["When you get there, text me.", "If it rains, we stay home."],
          },
          {
            title: "Telling a story to make it feel alive",
            examples: ["So yesterday, I walk into the office, and my boss says…"],
          },
        ],
        items: [
          story("what-do-you-do"),
          story("where-are-you-from"),
          story("what-do-you-do-for-fun"),
          story("how-do-you-get-to-work"),
          {
            kind: "final",
            slug: "final-1",
            title: "Final conversation 1",
            covers: [
              "what-do-you-do",
              "where-are-you-from",
              "what-do-you-do-for-fun",
              "how-do-you-get-to-work",
            ],
          },
          story("sorry-can-you-say-that-again"),
          story("explaining-a-problem"),
          story("giving-directions"),
          story("explaining-how-something-works"),
          {
            kind: "final",
            slug: "final-2",
            title: "Final conversation 2",
            covers: [
              "sorry-can-you-say-that-again",
              "explaining-a-problem",
              "giving-directions",
              "explaining-how-something-works",
            ],
          },
        ],
      },
      {
        slug: "present-continuous",
        title: "Present continuous",
        summary: "What's happening now, or around now.",
      },
      {
        slug: "present-perfect",
        title: "Present perfect",
        summary: "The past, connected to now.",
      },
      {
        slug: "present-perfect-continuous",
        title: "Present perfect continuous",
        summary: "Something that started in the past and is still going on.",
      },
    ],
  },
]

export function findGroup(slug: string) {
  return groups.find((g) => g.slug === slug)
}

export function findTense(group: string, tense: string) {
  return findGroup(group)?.tenses.find((t) => t.slug === tense)
}

export function findItem(group: string, tense: string, slug: string) {
  return findTense(group, tense)?.items?.find((i) =>
    i.kind === "story" ? i.story.slug === slug : i.slug === slug
  )
}

// Clé Convex d'une story ou d'une final conversation : "simple-present/final-1"
export function itemKey(tense: string, slug: string) {
  return `${tense}/${slug}`
}
