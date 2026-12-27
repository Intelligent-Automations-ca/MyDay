// The "How to use MyDay" guide, as plain data. The screen renders it, and the
// AI helper (ai-assist, mode howto_chat) answers ONLY from a compact copy of it
// (see compactGuide) that the client sends with each question.
import { safeHowtoResult } from '../../supabase/functions/_shared/howtoGuide.js';

export const TOPICS = [
  {
    id: 'bar', icon: 'home', title: 'Getting around',
    like: 'The bar at the bottom is like the rooms in a house — tap one to walk into it.',
    steps: [
      'On a phone, look at the bottom of the screen. There are five buttons. On a computer or tablet, the buttons are down the left side.',
      'Home shows your day. Medicines is your medicine list. Appointments holds your visits. Diary (Health diary) is your notes. On a phone, More opens Contacts, Games and Settings. On a computer or tablet they are all in the green side bar. This guide lives in Settings.',
      'The glass bubble shows the room you are in now. You can tap a button, or slide your finger along the bar and let go on the one you want.',
    ],
    go: '/', goLabel: 'Go to Home',
  },
  {
    id: 'dose', icon: 'check', title: 'Recording today’s medicine',
    like: 'Like ticking a box on a paper chart — but MyDay keeps the chart for you.',
    steps: [
      'Open Home or Medicines. Each medicine shows its scheduled time.',
      'After you have taken a dose, tap the “Record as taken” button next to it. It turns green and says “Taken”.',
      'Tapped it by mistake? Tap “Undo” on the message, or tap the medicine and choose “Remove this record”.',
      'If a dose says “Dose not recorded” (two hours after its time), tap “Review dose”. The time is already filled in — change it if you took it at another time, then tap “Submit”. MyDay never tells you to take a late dose — ask your pharmacist or doctor if you are unsure.',
      'Several doses to record at once? Tap “Record all … as taken”. You can tap “Undo” on the message if that was a mistake.',
    ],
    go: '/', goLabel: 'Go to Home',
  },
  {
    id: 'add', icon: 'plus', title: 'Adding a medicine',
    like: 'The + Add button is like a “new” drawer — everything you can add is inside.',
    steps: [
      'Open Medicines and tap the “Add” button at the top. (On Home, “Add” at the top opens a short menu — tap “Add a medicine”.)',
      'Answer one question at a time: its name, how much, what time, how often.',
      'Check the summary, then tap “Save medicine” — or “Save and add another” to go straight on to the next one.',
      'Adding several at once? Open Manage medicines and tap “Add several at once”: you check the whole list before anything is saved.',
    ],
    go: '/medication', state: { add: 'med' }, goLabel: 'Add a medicine now',
  },
  {
    id: 'notes', icon: 'pulse', title: 'Writing how you feel',
    like: 'Your health diary is like a notebook you bring to the doctor — so you never forget what happened.',
    steps: [
      'Open Health diary at the bottom.',
      'Tap a quick button like “Headache” or “Tired”, or tap “Add a health note”.',
      'Write what happened, then tap “Save note”.',
      'Tap “Chat with MyDay” on any note. A friendly helper cheers you on and asks a few simple questions to help you understand how you feel.',
      'The helper is not a doctor. Something feels serious? Don’t write it down first — call 911.',
    ],
    go: '/updates', state: { add: 'diary' }, goLabel: 'Write a note now',
  },
  {
    id: 'visits', icon: 'calendar', title: 'Appointments',
    like: 'Like the calendar on your fridge, but it reminds you before you need to leave.',
    steps: [
      'Open Appointments and tap “Add appointment”. MyDay asks one question at a time.',
      'Choose what it is for, then the day and time, then who you are seeing and where.',
      'Your next appointment shows at the top. Tap “See or change details” to add it to your phone’s calendar, change it or remove it.',
      'MyDay reminds you before the visit.',
    ],
    go: '/appointments', state: { add: 'appt' }, goLabel: 'Add an appointment now',
  },
  {
    id: 'guardian', icon: 'user', title: 'Letting family keep an eye out',
    like: 'A guardian is like a neighbour who checks your porch light is on — they can look, but never touch.',
    steps: [
      'Open Settings. “Guardians” is the first part under “Safety & care”.',
      'Tap “Invite a guardian” and type their name.',
      'Read them the 6-digit code. On their phone they open myday-1rn.pages.dev/guardian and type it in.',
      'They will see if you took your medicines and get an alert if you miss one. They can never change anything.',
    ],
    go: '/profile', state: { open: 'guardians' }, goLabel: 'Open Guardians',
  },
  {
    id: 'alerts', icon: 'bell', title: 'Turning on reminders',
    like: 'Like setting an alarm clock — MyDay rings when it is time for a pill.',
    steps: [
      'Open Settings and find “Alerts & reminders”, under “Safety & care”.',
      'First add MyDay to your home screen when it asks — then the alerts show as MyDay.',
      'Tap “Turn on alerts on this device”, then “Allow”.',
      'Tap “Send a test alert” to check it works.',
    ],
    go: '/profile', state: { open: 'alerts' }, goLabel: 'Open Alerts',
  },
  {
    id: 'lang', icon: 'globe', title: 'Changing the language',
    like: 'Like switching the TV to a channel in your language.',
    steps: [
      'Open Settings.',
      'Under “App settings”, tap “Language”, then tap the box.',
      'Pick your language. The screen reloads once and everything is in your language.',
    ],
    go: '/profile', state: { open: 'language' }, goLabel: 'Open Language',
  },
  {
    id: 'see', icon: 'eye', title: 'Making it easier to see',
    like: 'Like putting on reading glasses — bigger words, clearer lines.',
    steps: [
      'Open Settings. “Accessibility” is the first section, right under your name.',
      'Under “Text size” tap a bigger size.',
      'Turn on “More contrast”, “Bold text” or “Bigger buttons” if they help.',
      'The button at the top right switches between System (matches your device), Light and Dark. More colours are in Settings → Appearance.',
    ],
    go: '/profile', state: { open: 'access' }, goLabel: 'Open Accessibility',
  },
  {
    id: 'games', icon: 'brain', title: 'Brain games',
    like: 'Like a daily crossword — a few minutes that keep the mind sharp.',
    steps: [
      'Open Games at the bottom.',
      'Pick any game and follow the words on screen.',
      'Try one a day. Your progress is saved.',
    ],
    go: '/games', goLabel: 'Open Brain Games',
  },
];

// Only what the helper needs: ids, titles, steps and where the button goes.
export function compactGuide(topics = TOPICS) {
  return topics.map((t) => ({ id: t.id, title: t.title, steps: t.steps, go: t.go, goLabel: t.goLabel }));
}

/** Re-check a server answer in the browser (the server already did once). */
export function normaliseHowtoReply(raw, topics = TOPICS) {
  const r = safeHowtoResult(raw, topics);
  return { steps: r.steps, notCovered: r.notCovered, topic: topics.find((t) => t.id === r.topicId) || null };
}
