import type { Difficulty, Recurrence, Skill } from './types'
import { DIFFICULTY_XP } from './xp'

export type CategoryKey =
  | 'quran' | 'study' | 'football' | 'fitness' | 'reading' | 'confidence'
  | 'coding' | 'business' | 'cooking' | 'languages' | 'organise' | 'creative'

export interface Category {
  key: CategoryKey
  name: string
  short: string
  color: string
  /** icon + category used when the player starts a skill from this category */
  skill: { name: string; icon: string; category: string }
  /** words that map a player's own skill name, goal or search onto this category */
  match: RegExp
  line: string
}

export const CATEGORIES: Category[] = [
  { key: 'quran', name: 'Quran & Islamic learning', short: 'Quran', color: '#19D9A2', line: 'Recite, revise, reflect.',
    skill: { name: 'Quran Memorisation', icon: 'BookMarked', category: 'Faith' }, match: /quran|qur'an|hifz|tajw[ie]+d|surah|ayah|ayat|islam|deen|seerah|hadith|dua|prayer|salah/i },
  { key: 'study', name: 'GCSE revision & education', short: 'Study', color: '#6D7CFF', line: 'Small sessions, big grades.',
    skill: { name: 'Academic Revision', icon: 'GraduationCap', category: 'Learning' }, match: /revis|gcse|a-?level|study|exam|academic|school|maths?|science|physics|chemistry|biology|history|geography|homework|uni/i },
  { key: 'football', name: 'Football & sports', short: 'Football', color: '#9BD94A', line: 'Touch by touch.',
    skill: { name: 'Football', icon: 'Goal', category: 'Sport' }, match: /football|soccer|sport|basketball|cricket|tennis|boxing|swim|badminton|rugby/i },
  { key: 'fitness', name: 'Fitness', short: 'Fitness', color: '#FF8A4C', line: 'Stronger than last week.',
    skill: { name: 'Fitness', icon: 'Dumbbell', category: 'Fitness' }, match: /fitness|gym|calisthen|workout|strength|lift|run|cardio|health|yoga|mobility/i },
  { key: 'reading', name: 'Reading', short: 'Reading', color: '#4CB4FF', line: 'One more chapter.',
    skill: { name: 'Reading', icon: 'BookOpen', category: 'Learning' }, match: /read|book|novel|literature/i },
  { key: 'confidence', name: 'Confidence & communication', short: 'Confidence', color: '#E56BFF', line: 'Say it out loud.',
    skill: { name: 'Confidence & Speaking', icon: 'Mic', category: 'Personal' }, match: /confiden|speak|public|communicat|social|present|interview|debate/i },
  { key: 'coding', name: 'Coding', short: 'Coding', color: '#22CDC0', line: 'Build the thing.',
    skill: { name: 'Coding', icon: 'Code', category: 'Learning' }, match: /cod(e|ing)|program|dev|python|javascript|software|web|app|computer|ai\b/i },
  { key: 'business', name: 'Business & entrepreneurship', short: 'Business', color: '#F5B83D', line: 'Ship, sell, learn.',
    skill: { name: 'Business', icon: 'Briefcase', category: 'Career' }, match: /business|entrepre|money|sell|market|startup|finance|career|invest/i },
  { key: 'cooking', name: 'Cooking', short: 'Cooking', color: '#FF6B8A', line: 'Feed someone well.',
    skill: { name: 'Cooking', icon: 'ChefHat', category: 'Life skills' }, match: /cook|bak(e|ing)|chef|kitchen|food|meal/i },
  { key: 'languages', name: 'Languages', short: 'Languages', color: '#F5B83D', line: 'A new word, a new door.',
    skill: { name: 'Languages', icon: 'Languages', category: 'Learning' }, match: /arabic|language|spanish|french|german|urdu|pashto|dari|turkish|vocab|mandarin|italian/i },
  { key: 'organise', name: 'Personal organisation', short: 'Organise', color: '#22CDC0', line: 'Clear space, clear head.',
    skill: { name: 'Personal Habits', icon: 'ListChecks', category: 'Personal' }, match: /habit|organi[sz]|tidy|routine|plan|clean|productiv|sleep|chores?/i },
  { key: 'creative', name: 'Creative hobbies', short: 'Creative', color: '#FF8A4C', line: 'Make something daft.',
    skill: { name: 'Creative', icon: 'Palette', category: 'Creative' }, match: /creativ|draw|art|music|guitar|piano|photo|write|writing|paint|craft|design|film|video/i },
]
export const categoryByKey = Object.fromEntries(CATEGORIES.map((c) => [c.key, c])) as Record<CategoryKey, Category>

export interface QuestTemplate {
  id: string
  cat: CategoryKey
  title: string
  minutes: number
  difficulty: Difficulty
  recurrence: Recurrence
  xp: number
  keywords: string
  tip: string
}

// title | minutes | difficulty (t e m h x) | recurrence (d w o) | search words | tip
const RAW: Record<CategoryKey, string> = {
  quran: `
Revise one surah you have memorised|15|e|d|murajaah hifz review recite|Recite from memory first, then check against the mushaf and mark any slips.
Memorise five new ayat|30|h|d|hifz memorize memorise ayahs new|Listen to each ayah three times, repeat it ten times, then link it to the one before.
Memorise one new ayah|10|e|d|hifz memorise small ayah|Small and steady. Use it in your next prayer.
Practise one tajweed rule|15|m|d|tajwid makharij rules ghunnah madd|Pick a single rule and find five examples of it on one page.
Read Surah Al-Kahf|35|m|w|friday jumuah kahf read|A lovely Friday habit. Split it into halves if time is short.
Read Surah Al-Mulk before bed|10|e|d|mulk night evening read|Follow the translation on the nights you have an extra five minutes.
Read a surah you choose, with translation|20|e|d|read translation meaning understand|Write down one line that stayed with you.
Recite to a teacher or family member|20|h|w|teacher listen correct recite|Ask them to stop you at every mistake. That is the point.
Listen to a reciter and follow along|15|t|d|listen audio qari recitation|Keep your finger on the text and notice where they pause.
Learn the meaning of ten Quranic words|15|m|d|vocabulary arabic words meaning|Start with the words that repeat most often.
Read the tafsir of three ayat|25|m|w|tafsir explanation meaning study|Use a source your teacher or mosque recommends.
Memorise a short daily dua|10|e|o|dua supplication memorise|Choose one you will use today, such as before eating or travelling.
Read a chapter of the seerah|25|m|w|seerah prophet biography history|Tell someone at home what happened in it.
Revise a full juz|60|x|w|juz murajaah hifz long revision|Break it into four quarters and rest between them.
Record yourself reciting and listen back|15|m|w|record audio tajweed self check|Compare it with a reciter you admire, one ayah at a time.
Plan this week's hifz schedule|10|t|w|plan schedule hifz week|Leave one day empty for catching up.`,
  study: `
Complete a past paper under timed conditions|60|x|w|exam gcse mock timed paper|Phone in another room. Mark it the same day.
Mark a past paper and log every mistake|30|h|w|mark scheme mistakes correct gcse|Write why you lost each mark, not just the right answer.
Revise one topic for 25 minutes|25|m|d|pomodoro focus topic revise session|Finish by writing three things from memory.
Review 20 flashcards|10|e|d|flashcards anki quizlet active recall|Say the answer aloud before you flip.
Make flashcards for one topic|25|m|w|flashcards create notes topic|One idea per card. Short beats complete.
Do a 50-minute focus session|50|h|d|focus deep work study session|Choose the exact task before you start the clock.
Solve ten maths questions on a weak topic|30|h|d|maths math algebra geometry practice|If you get three right in a row, make them harder.
Write one English essay paragraph|20|m|d|english literature essay analysis quote|One quote, one technique, one effect on the reader.
Learn three key quotes|15|m|d|english literature quotes memorise poem|Cover, write, check. Then use one in a sentence.
Explain a topic aloud without notes|15|h|w|feynman teach explain blurting recall|Every place you get stuck is what to revise next.
Blurt everything you know about a topic|15|m|d|blurting recall page notes science|Fill in the gaps afterwards in a different colour.
Practise one required science practical|25|m|w|biology chemistry physics practical method|Know the variables, the method and one source of error.
Draw a labelled diagram from memory|15|m|w|biology geography diagram label|Check it, then redraw only the parts you missed.
Watch one lesson and summarise it in five lines|20|e|d|video lesson summary notes online|Pause and predict the next step as you watch.
Finish tonight's homework before dinner|40|m|d|homework school assignment evening|Start with the piece you least want to do.
Plan the week's revision timetable|15|e|w|timetable plan revision schedule|Put your weakest subject where your energy is highest.
Ask a teacher about something you do not understand|10|h|w|teacher question help ask|Write the question down first so it is easy to ask.`,
  football: `
Practise close-control dribbling|20|m|d|dribble cones ball control|Small touches with both feet. Look up every third touch.
Complete 50 keepy-uppies|15|m|d|juggling kick ups keepie uppies touch|They can be spread over several attempts. Beat your best run.
Take 30 shots with your weaker foot|25|h|w|shooting weak foot finishing striker|Aim for corners before power.
Practise first touch against a wall|20|m|d|first touch passing wall control|Alternate feet and turn away from the wall on every fifth ball.
Do a sprint and agility ladder session|25|h|w|speed agility sprint ladder|Full rest between sprints. Quality over tiredness.
Learn one new skill move|30|h|w|skill move trick stepover elastico|Walk through it slowly ten times before adding speed.
Watch a match and study one player|45|e|w|watch analyse position tactics match|Follow them off the ball, not just on it.
Play a match or small-sided game|60|h|w|match five a side play team|Set one personal target before kick-off.
Practise 20 free kicks or corners|25|m|w|free kick corner set piece crossing|Same run-up every time.
Do 15 minutes of footwork drills|15|e|d|footwork toe taps foundations drills|Toe taps, foundations, sole rolls. A minute each, then repeat.
Stretch and recover after training|15|t|d|stretch recovery cool down flexibility|Hips, hamstrings, calves. Breathe out as you lengthen.
Work on passing accuracy|20|m|w|passing accuracy long pass partner|Pick a target the size of a bag. Count your hits out of 20.
Practise a different sport for 30 minutes|30|m|w|sport basketball cricket tennis badminton swimming|New movement patterns make you a better athlete.
Do a jog of 3 km at an easy pace|22|m|w|run stamina endurance jog cardio|You should be able to chat the whole way.
Pack your kit the night before|5|t|w|kit prepare organise training|Boots, water, shin pads, socks.`,
  fitness: `
Do a full-body bodyweight workout|30|h|w|workout bodyweight calisthenics strength|Three rounds: push, pull, squat, core.
Complete 50 push-ups in total|15|m|d|push ups pushups chest calisthenics|Any number of sets. Stop two reps before failure.
Practise pull-ups or rows|15|h|w|pull ups back rows calisthenics|Slow lowers count double for learning.
Hold a plank for three rounds|8|e|d|plank core abs|Squeeze your glutes and keep breathing.
Walk 8,000 steps today|70|m|d|walk steps move outside|Take one call or podcast on foot.
Go for a 20-minute run|20|m|w|run cardio jog endurance|Start slower than you think you should.
Do a 10-minute mobility routine|10|e|d|mobility stretch flexibility hips|Best straight after waking or before bed.
Train legs with squats and lunges|25|h|w|legs squats lunges strength|Full range first, then more reps.
Do a 12-minute HIIT session|12|h|w|hiit interval cardio circuit|Thirty seconds on, thirty off.
Drink eight glasses of water|5|t|d|water hydrate health|Keep a bottle where you study.
Practise a handstand or balance skill|15|m|w|handstand balance skill calisthenics|Use a wall and film one attempt.
Take a proper rest day|10|t|w|rest recover sleep recovery|Rest is part of training. Go for a gentle walk if you like.
Log your workout and beat one number|10|e|w|log progress track record personal best|One more rep is a win.
Cycle or swim for 30 minutes|30|m|w|cycle swim bike cardio|Easy pace, steady breathing.`,
  reading: `
Read ten pages|15|e|d|pages book daily read|Leave the book on your pillow in the morning.
Read for 30 minutes without your phone|30|m|d|focus phone free reading|Put the phone in another room, not face down.
Finish one chapter|25|m|d|chapter novel book finish|Stop somewhere interesting so tomorrow is easy.
Read one non-fiction article and note the main idea|15|e|d|article nonfiction essay idea notes|One sentence. If you cannot, read the ending again.
Finish a whole book|240|x|o|finish complete novel book|Split the pages by the days you have.
Write a five-line review of a book|15|m|o|review reflect write opinion|Who would you give it to, and why?
Visit a library or bookshop and choose something new|45|e|o|library bookshop browse choose|Pick one book from a shelf you usually walk past.
Read a classic short story|30|m|w|short story classic literature|Read the first paragraph twice.
Look up and use three new words|10|e|d|vocabulary words dictionary|Use each in a message or conversation today.
Read something in a genre you never read|30|m|o|genre explore poetry science fiction|Give it 20 pages before you judge it.
Read to a younger sibling or friend|15|e|w|aloud sibling family storytelling|Do the voices. Always do the voices.
Read a biography of someone you admire|40|m|w|biography memoir inspiration|Note one decision you would have made differently.
Build a reading list of five books|15|t|o|reading list plan tbr|Ask two people for one recommendation each.
Discuss a book with someone|20|m|w|discuss club talk book|Ask what they disagreed with.`,
  confidence: `
Speak up once in a group or lesson|5|h|d|speak group class question|Prepare the first six words. The rest will follow.
Start a conversation with someone new|10|h|w|conversation meet new people social|Ask about what they are doing right now.
Give a two-minute talk to the mirror|10|m|d|speech practise presentation talk|Stand up. Hands out of pockets.
Record a one-minute video of yourself speaking|15|m|w|record video speaking camera|Watch it once for content and once for pace.
Give a genuine compliment|2|e|d|compliment kind social|Be specific about what you noticed.
Hold eye contact in three conversations|10|m|d|eye contact body language|Look at one eye, then the other. It feels natural.
Say no politely to something|5|h|w|boundaries no assertive|Short and warm. You do not owe a long reason.
Present something to a small audience|20|x|o|present audience public speaking|Know your first and last line by heart.
Practise answers to five interview questions|30|h|w|interview job college practise|One real story per answer.
Make a phone call you have been avoiding|10|h|o|phone call avoid brave|Write your first sentence on paper.
Write three things you did well today|5|t|d|journal gratitude reflect positive|Tiny ones count.
Ask for feedback on something you made|10|h|w|feedback improve ask|Ask: what is one thing I should change?
Practise slow, clear speech for ten minutes|10|e|d|clarity pace voice speech reading aloud|Read a page aloud and pause at every full stop.
Join a club, class or event|60|h|o|club join event community|Arrive five minutes early. It is easier than arriving late.`,
  coding: `
Build a small application|120|x|o|project build app website|Write down the one thing it must do. Build only that.
Solve one programming problem|30|m|d|leetcode kata algorithm problem practise|Explain your approach in plain English before coding.
Learn one new concept and use it|30|m|d|learn concept tutorial documentation|Close the tutorial and rebuild it from memory.
Fix a bug you have been ignoring|40|h|w|debug bug fix error|Reproduce it first. Change one thing at a time.
Write tests for a function|25|m|w|tests unit testing quality|Test the odd cases: empty, huge, wrong type.
Read someone else's code for 20 minutes|20|m|w|open source read code review|Find one trick worth stealing.
Refactor something messy|35|h|w|refactor clean code improve|Tests green before, tests green after.
Commit code to a project today|30|m|d|git commit github streak project|Small commits with honest messages.
Recreate a web page layout you like|60|h|w|html css layout frontend design|Pick one section, not the whole site.
Follow a tutorial, then change three things|45|m|w|tutorial learn modify python javascript|The changes are where the learning happens.
Automate a boring task|60|h|o|automate script python productivity|If you do it every week, it is worth a script.
Learn five keyboard shortcuts in your editor|10|t|o|shortcuts editor vscode speed|Stick them on a note by the screen.
Explain a piece of code to a friend|15|m|w|explain teach rubber duck|If they nod too early, ask them to explain it back.
Deploy something and share the link|45|h|o|deploy publish share website launch|Unfinished and live beats perfect and local.
Sketch the design of an app idea|30|e|o|idea plan wireframe sketch design|Three screens on paper is plenty.`,
  business: `
Write down ten business ideas|15|e|w|ideas brainstorm startup|Bad ideas are allowed. Aim for quantity.
Talk to one potential customer|20|h|w|customer interview research validate|Ask about their problem, not your idea.
Sell something you no longer need|40|m|o|sell ebay vinted money declutter|Good light, honest description, fair price.
Read ten pages of a business book|15|e|d|read business book learn|Write one idea you could test this week.
Make a one-page plan for an idea|40|h|o|plan canvas model startup|Who, what problem, what price, how they find you.
Track every pound you spend today|5|t|d|budget money track finance spending|No judging. Just notice.
Research three competitors|30|m|o|research competitor market analysis|What do their unhappy customers say?
Design a simple logo or brand page|45|m|o|brand logo design identity|Two colours, one font.
Post something useful online|25|m|w|content marketing social post audience|Teach one thing you learned this week.
Launch a tiny offer to five people|60|x|o|launch offer sell service|A message to someone you know counts as a launch.
Learn one money concept|20|m|w|finance invest profit margin tax learn|Explain it to someone at home.
Set a savings target and move the first pound|10|e|o|save savings goal money|Make it automatic if you can.
Write a clear, polite sales message|20|m|w|email sales copywriting message|Their problem first, your offer second.
Review what you earned and learned this month|20|e|o|review monthly reflect income|Keep one thing, drop one thing.`,
  cooking: `
Cook a meal from scratch|45|m|w|cook dinner recipe scratch|Read the whole recipe before you start.
Learn a new recipe|60|h|w|new recipe learn dish|Write what you would change next time.
Cook dinner for your family|60|h|w|family dinner serve cook|Ask someone to choose the dish.
Master eggs three ways|25|m|o|eggs scrambled omelette breakfast technique|Low heat and patience for scrambled.
Practise knife skills on vegetables|15|e|w|knife chop dice prep technique|Claw grip. Slow is smooth.
Prepare tomorrow's lunch tonight|15|e|d|lunch prep pack meal|Pack it before you sit down for the evening.
Bake something|75|m|w|bake cake bread cookies oven|Weigh everything. Baking forgives less than cooking.
Cook a dish from another culture|60|h|w|culture world cuisine new flavour|Find the story behind it while it simmers.
Make a healthy breakfast|10|t|d|breakfast healthy morning|Protein first and you will feel it by eleven.
Cook without wasting anything|40|m|w|leftovers waste fridge clear|Use the oldest thing in the fridge first.
Make a sauce from scratch|25|m|w|sauce pasta curry base|Taste, salt, taste, acid, taste.
Clean the kitchen completely after cooking|15|e|d|clean tidy wash up|Wash up while things simmer.
Plan a week of meals|20|e|w|plan meal week shopping list|Two easy nights, one adventurous one.
Perfect one signature dish|60|x|o|signature master dish perfect|Cook it three times in two weeks. Change one thing each time.`,
  languages: `
Learn five new Arabic words|10|e|d|arabic vocabulary words vocab|Say each one in a sentence about today.
Learn ten new words in any language|15|m|d|vocabulary words spanish french vocab|Group them by theme so they stick.
Practise reading Arabic script for 15 minutes|15|m|d|arabic reading script letters|Read aloud, slowly, without skipping.
Hold a five-minute conversation in your target language|15|h|w|speaking conversation practise partner|Mistakes are the entry fee.
Write a short diary entry in another language|15|h|w|writing diary journal practise|Four sentences. Use a word you learned this week.
Watch something in your target language|30|e|w|listen watch film series subtitles|Use subtitles in that language if you can.
Learn one grammar pattern and write five examples|20|m|w|grammar verbs conjugation tense|Make the examples about your own life.
Review yesterday's vocabulary|8|t|d|review spaced repetition vocab|Test yourself before you look.
Shadow a native speaker for ten minutes|10|m|d|shadow pronunciation accent listening|Copy the rhythm, not just the sounds.
Label ten things at home in another language|15|e|o|labels home nouns vocabulary|Leave the notes up for a week.
Learn a song or poem by heart|40|h|o|nasheed song poem memorise|Translate it first so it means something.
Order, greet or thank someone in their language|5|m|w|greet thank real life speak|Watch their face when you do.
Finish one lesson of a course|20|e|d|course lesson app duolingo|Write one line of notes away from the screen.
Translate a short paragraph|20|m|w|translate reading practise|Go for meaning, not word by word.`,
  organise: `
Make your bed and plan the day|8|t|d|bed morning plan routine habit|Choose three things. Only three.
Tidy your room for 15 minutes|15|e|d|tidy clean room declutter|Set a timer and stop when it rings.
Write tomorrow's to-do list tonight|5|t|d|todo list evening plan|Put the hardest one first.
Clear your inbox and messages|20|m|w|inbox email messages clear|Reply, archive or delete. Nothing goes back.
Sort one drawer, shelf or bag|15|e|w|declutter sort drawer shelf|If you forgot you owned it, let it go.
Sleep before 11pm|5|m|d|sleep early night rest bed|Screens off half an hour earlier.
Keep your phone away for two hours|120|h|d|phone screen time focus detox|Tell people first so nobody worries.
Do one thing you have been putting off|30|h|w|procrastinate avoid task finish|Start with two minutes. Then decide.
Review your week and set three goals|20|m|w|review weekly goals reflect|Celebrate first, then plan.
Back up your photos and files|25|e|o|backup files photos computer|Two copies, one of them somewhere else.
Pack your bag the night before|5|t|d|bag prepare school morning|Check tomorrow's timetable while you do it.
Do your laundry start to finish|60|e|w|laundry wash clothes fold|Folded and put away is the finish line.
Set up a calendar for the month|20|e|o|calendar month plan dates|Add birthdays and deadlines first.
Spend ten quiet minutes doing nothing|10|e|d|calm quiet breathe mindful rest|No phone, no music. Just breathe.
Help with a chore nobody asked you to do|15|e|w|help chore family kind|Do it without announcing it.`,
  creative: `
Draw for 15 minutes|15|e|d|draw sketch art pencil|Draw what you see, not what you know.
Practise an instrument for 20 minutes|20|m|d|music guitar piano instrument practise|Slow the hard bar right down.
Take ten photos on one theme|25|e|w|photography photo camera theme|Pick a colour, a shape or a shadow.
Write 300 words of a story|25|m|d|write story fiction creative|Do not edit until the end.
Learn a new song|45|h|w|song music learn cover|Learn the ending first.
Make something with your hands|60|m|w|craft make build diy paper|Finished and wonky beats perfect and imaginary.
Edit a short video|60|h|o|video edit film montage|Cut it, then cut a third more.
Design a poster for something you love|45|m|o|design poster graphic canva|One idea, big.
Write a poem|20|m|w|poem poetry write haiku|Start with something you can touch.
Copy a masterpiece to learn from it|45|h|o|copy master study art paint|Choose a small corner and do it well.
Try calligraphy or hand lettering|25|m|w|calligraphy lettering arabic pen|Slow strokes. Breathe out on the long ones.
Share something you made|10|h|w|share publish post show|Say what you learned, not what is wrong with it.
Fill one page of a sketchbook or journal|20|e|d|sketchbook journal page art|Leave no white corner.
Start a 7-day creative challenge|20|m|o|challenge series daily create|Same size, same tools, seven ideas.`,
}

const D: Record<string, Difficulty> = { t: 'trivial', e: 'easy', m: 'medium', h: 'hard', x: 'epic' }
const R: Record<string, Recurrence> = { d: 'daily', w: 'weekly', o: 'once' }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)

export const LIBRARY: QuestTemplate[] = (Object.keys(RAW) as CategoryKey[]).flatMap((cat) =>
  RAW[cat].trim().split('\n').map((line) => {
    const [title, min, d, r, keywords, tip] = line.split('|')
    return { id: `${cat}/${slug(title)}`, cat, title, minutes: Number(min), difficulty: D[d], recurrence: R[r], xp: DIFFICULTY_XP[D[d]], keywords, tip }
  }))
export const templateById = new Map(LIBRARY.map((t) => [t.id, t]))

/** Which library category a free-text name (skill, goal, search) belongs to. */
export function categoryFor(text: string): CategoryKey | undefined {
  return CATEGORIES.find((c) => c.match.test(text))?.key
}
export function skillForCategory(cat: CategoryKey, skills: Skill[]): Skill | undefined {
  return skills.find((s) => !s.archived && categoryFor(s.name) === cat)
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ')
/** crude stemmer: enough for "memorising" ~ "memorise", "recipes" ~ "recipe" */
const stem = (w: string) => w.replace(/(ising|izing|ise|ize)$/, 'is').replace(/(ing|ed|es|s|e)$/, '')
const index = LIBRARY.map((t) => ({
  t,
  title: norm(t.title).split(/\s+/).filter(Boolean).map(stem),
  extra: norm(`${t.keywords} ${categoryByKey[t.cat].name} ${t.recurrence} ${t.difficulty}`).split(/\s+/).filter(Boolean).map(stem),
  tip: norm(t.tip).split(/\s+/).filter(Boolean).map(stem),
}))
const STOP = new Set(['a', 'an', 'the', 'to', 'for', 'my', 'of', 'in', 'on', 'and', 'or', 'i', 'want', 'some', 'with', 'me'].map(stem))

export interface LibraryFilter { cat?: CategoryKey; maxMinutes?: number; difficulty?: Difficulty; recurrence?: Recurrence }

/** Ranked local search. Every word must match somewhere; title matches weigh most. */
export function searchLibrary(query: string, f: LibraryFilter = {}): QuestTemplate[] {
  const words = norm(query).split(/\s+/).filter(Boolean).map(stem).filter((w) => w && !STOP.has(w))
  const pass = (t: QuestTemplate) =>
    (!f.cat || t.cat === f.cat) && (!f.maxMinutes || t.minutes <= f.maxMinutes) &&
    (!f.difficulty || t.difficulty === f.difficulty) && (!f.recurrence || t.recurrence === f.recurrence)
  if (!words.length) return LIBRARY.filter(pass)
  const hit = (list: string[], w: string) => (list.includes(w) ? 1 : list.some((x) => x.startsWith(w)) ? 0.7 : 0)
  return index
    .filter((e) => pass(e.t))
    .map((e) => {
      let score = 0
      for (const w of words) {
        const s = Math.max(hit(e.title, w) * 5, hit(e.extra, w) * 3, hit(e.tip, w))
        if (!s) return { e, score: 0 }
        score += s
      }
      return { e, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.e.t)
}
