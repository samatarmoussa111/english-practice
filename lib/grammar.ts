// Contenu de la page Grammar use : temps → structures → sujets.
// Un sujet = une histoire + un dialogue entre des personnes de l'histoire.
// Les sujets sont choisis et validés avec l'utilisateur avant d'être ajoutés.

export type Line = { speaker: string; text: string }

export type Topic = {
  slug: string
  title: string
  story: string[]
  dialogue: { context?: string; lines: Line[] }
}

export type Pattern = {
  name: string
  positive: string
  negative: string
  question: string
  negativeQuestion: string
}

export type Structure = {
  slug: string
  title: string
  summary: string
  patterns: Pattern[]
  topics: Topic[]
}

export type Time = {
  slug: string
  title: string
  summary: string
  structures: Structure[]
}

export const forms = [
  { key: "positive", label: "Positive", sign: "+" },
  { key: "negative", label: "Negative", sign: "−" },
  { key: "question", label: "Question", sign: "?" },
  { key: "negativeQuestion", label: "Negative question", sign: "−?" },
] as const

export const modals = [
  "can",
  "could",
  "may",
  "might",
  "should",
  "must",
  "have to",
  "would",
]

const beTopics: Topic[] = [
  {
    slug: "still-living-with-your-parents-at-30",
    title: "Still living with your parents at 30",
    story: [
      "Marcus is 30. He's a nurse at a big hospital, he makes decent money, and he's still living in the bedroom he grew up in. The soccer posters are gone, but the bed is the same, and it's way too small for him.",
      "He's not broke, and he's not lazy either. He's saving up for a house. Rent is crazy in his city, so he's staying with his parents so that he can put most of his paycheck aside. He's already halfway to his down payment.",
      'His mom is thrilled. She\'s always making his favorite meals, and she\'s even doing his laundry, which is kind of embarrassing at his age. His dad is less excited. He loves his son, but he\'s getting fed up with the dirty dishes in the sink and the car that\'s always blocking the driveway. "As long as you\'re under my roof," he says, "you\'re washing your own plates."',
      "Then there's Nina, his girlfriend. She isn't asking for a big house. She just wants a place where they can be by themselves, without his mom knocking on the door to see if they're hungry. She wishes he would just rent something small. If it were up to her, they'd be living together already.",
      "Marcus keeps telling her it's only one more year. The problem is, that's exactly what he said last year.",
    ],
    dialogue: {
      context: "Chris and Dana work with Marcus. They're on their break.",
      lines: [
        { speaker: "Chris", text: "Are you coming to Marcus's birthday thing on Saturday?" },
        { speaker: "Dana", text: "Yeah. Where is it?" },
        { speaker: "Chris", text: "At his parents' house." },
        { speaker: "Dana", text: "He's still living there? Isn't he turning 31?" },
        { speaker: "Chris", text: "So what? He's saving up for a house. I think it's pretty smart, actually." },
        { speaker: "Dana", text: "Smart? His mom is doing his laundry, Chris." },
        { speaker: "Chris", text: "Okay, that part is a little weird. But if I could move back in with my parents, I'd do it tomorrow." },
        { speaker: "Dana", text: "No, you wouldn't. You'd lose your mind after a week." },
        { speaker: "Chris", text: "Maybe. But I'm paying $1,600 a month for a place where the heat barely works, and I can't even get my landlord to fix it. So who's the smart one here?" },
        { speaker: "Dana", text: "At least you're on your own. You're taking care of yourself. He's just too comfortable to leave." },
        { speaker: "Chris", text: "Comfortable? He's sleeping in a kid's bed!" },
        { speaker: "Dana", text: "Then why isn't he looking for a place?" },
        { speaker: "Chris", text: "Because he's not ready. He doesn't want to rush into something he'll regret." },
        { speaker: "Dana", text: "And what about Nina? Aren't you worried she'll get sick of waiting?" },
        { speaker: "Chris", text: "Honestly, yeah, a little. I feel like she's putting up with a lot." },
        { speaker: "Dana", text: "Exactly. I'm not saying he's a bad guy. I just hope he figures it out before she's gone." },
        { speaker: "Chris", text: "Fair enough. So, are we getting him a gift?" },
        { speaker: "Dana", text: "Yeah. A laundry basket." },
      ],
    },
  },
  {
    slug: "the-sink-is-leaking",
    title: "The sink is leaking",
    story: [
      "It's Sunday night and the kitchen sink is leaking. It's just a slow drip, but the cabinet underneath is soaked and it's starting to smell.",
      "Ray is lying on his back with his head under the sink. It's cramped in there, and he can barely see what he's doing. The pipe is old and kind of rusty, and the nut he's trying to tighten won't budge. Every time he pulls on the wrench, more water runs down his arm.",
      "Denise is sitting on the floor next to him with a flashlight. Everything they keep under the sink is all over the kitchen: sponges, trash bags, three half-empty bottles of dish soap. There's a bucket under the pipe, and she has to dump it out in the bathtub every ten minutes.",
      "The dinner dishes are still piled up on the counter. There's a plumber down the street, but he charges double on weekends.",
    ],
    dialogue: {
      lines: [
        { speaker: "Ray", text: "Can you move the light a little? No, the other way." },
        { speaker: "Denise", text: "Like this?" },
        { speaker: "Ray", text: "Yeah, right there. Don't move." },
        { speaker: "Denise", text: "My arm's getting tired." },
        { speaker: "Ray", text: "Two more minutes. Hand me that rag, would you?" },
        { speaker: "Denise", text: "Which one? They're all wet." },
        { speaker: "Ray", text: "Whichever one's the least wet." },
        { speaker: "Denise", text: "Here. Is it supposed to be making that noise?" },
        { speaker: "Ray", text: "What noise?" },
        { speaker: "Denise", text: "That squeaking." },
        { speaker: "Ray", text: "That's just the wrench. It keeps slipping." },
        { speaker: "Denise", text: "Okay, well, the bucket's almost full again." },
        { speaker: "Ray", text: "Already? I just turned the water off." },
        { speaker: "Denise", text: "Are you sure? Because it's still dripping." },
        { speaker: "Ray", text: "I turned the handle on the left." },
        { speaker: "Denise", text: "Ray, that's the hot water. The cold's still on." },
        { speaker: "Ray", text: "...Can you mop that up before I get out?" },
      ],
    },
  },
]

export const times: Time[] = [
  {
    slug: "present",
    title: "Present",
    summary: "4 structures, 7 patterns, 4 forms.",
    structures: [
      {
        slug: "be",
        title: "BE",
        summary: "am, is, are",
        patterns: [
          {
            name: "BE + something",
            positive: "You're tired.",
            negative: "You're not tired.",
            question: "Are you tired?",
            negativeQuestion: "Aren't you tired?",
          },
          {
            name: "BE + doing + something",
            positive: "You're watching the game.",
            negative: "You're not watching the game.",
            question: "Are you watching the game?",
            negativeQuestion: "Aren't you watching the game?",
          },
        ],
        topics: beTopics,
      },
      {
        slug: "have",
        title: "HAVE",
        summary: "have, has",
        patterns: [
          {
            name: "HAVE + something",
            positive: "You have a car.",
            negative: "You don't have a car.",
            question: "Do you have a car?",
            negativeQuestion: "Don't you have a car?",
          },
          {
            name: "HAVE + done + something",
            positive: "You've finished your shift.",
            negative: "You haven't finished your shift.",
            question: "Have you finished your shift?",
            negativeQuestion: "Haven't you finished your shift?",
          },
          {
            name: "HAVE + been doing + something",
            positive: "You've been learning English.",
            negative: "You haven't been learning English.",
            question: "Have you been learning English?",
            negativeQuestion: "Haven't you been learning English?",
          },
        ],
        topics: [],
      },
      {
        slug: "do",
        title: "DO",
        summary: "do, does",
        patterns: [
          {
            name: "DO + something",
            positive: "You play soccer.",
            negative: "You don't play soccer.",
            question: "Do you play soccer?",
            negativeQuestion: "Don't you play soccer?",
          },
        ],
        topics: [],
      },
      {
        slug: "modals",
        title: "MODALS",
        summary: modals.join(", "),
        patterns: [
          {
            name: "MODAL + do + something",
            positive: "You can help me.",
            negative: "You can't help me.",
            question: "Can you help me?",
            negativeQuestion: "Can't you help me?",
          },
        ],
        topics: [],
      },
    ],
  },
  { slug: "past", title: "Past", summary: "What happened before.", structures: [] },
  { slug: "future", title: "Future", summary: "What comes next.", structures: [] },
]

export const findTime = (slug: string) =>
  times.find((t) => t.slug === slug && t.structures.length > 0)

export const findStructure = (time: string, slug: string) =>
  findTime(time)?.structures.find((s) => s.slug === slug && s.topics.length > 0)
