import { DatabaseRow } from "./types";

export interface EnglishSyllabusItem {
  srNo: number;
  chapter: string;
  topic: string;
  learningOutcome: string;
  teachingAid: string;
  homework: string;
  teachingTime?: string;
}

// Function to deduce chapter title from topic
function getChapterFromTopic(topic: string): string {
  if (topic.startsWith("Cheetah's Tears")) return "Unit 1 – Cheetah's Tears";
  if (topic.startsWith("Dental Health")) return "Unit 2 – Dental Health";
  if (topic.startsWith("Mohan and His Veena")) return "Unit 3 – Mohan and His Veena";
  if (topic.startsWith("Call of the Hills")) return "Unit 4 – Call of the Hills";
  if (topic.startsWith("Rani Ki Vaav")) return "Unit 5 – Rani Ki Vaav";
  if (topic.startsWith("The Night Train at Deoli")) return "Unit 6 – The Night Train at Deoli";
  if (topic.startsWith("Adolescents Speak")) return "Unit 7 – Adolescents Speak";
  if (topic.startsWith("A Day in the Life of an Indian Fighter Pilot") || topic.startsWith("Fighter Pilot")) return "Unit 8 – A Day in the Life of an Indian Fighter Pilot";
  if (topic.startsWith("Friend from the Sky")) return "Unit 9 – Friend from the Sky";
  if (topic.startsWith("Ecology for Peace")) return "Unit 10 – Ecology for Peace";
  if (topic.startsWith("Valley of Flowers")) return "Unit 11 – Valley of Flowers";
  if (topic.startsWith("The River")) return "Poem 1 – The River";
  if (topic.startsWith("The Useful Plough")) return "Poem 2 – The Useful Plough";
  if (topic.startsWith("Be the Best")) return "Poem 3 – Be the Best";
  if (topic.startsWith("Saw the Sea")) return "Poem 4 – Saw the Sea";
  if (topic.startsWith("Unit 12 – Poetry Revision")) return "Unit 12 – Poetry Revision";
  if (topic.startsWith("Full Course Revision")) return "Full Course Revision";
  return topic.split("–")[0].trim();
}

export const STD_9_ENGLISH_RAW_DATA = [
  {
    srNo: 1,
    topic: "Cheetah's Tears: Introduction & Background",
    learningOutcome: "Students will identify the background and context of the lesson. Students will explain the purpose of the lesson in simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Pictures",
    homework: "1. Write 5 sentences about the lesson. 2. Explain the title in your own words."
  },
  {
    srNo: 2,
    topic: "Cheetah's Tears – First Reading",
    learningOutcome: "Students will read the opening part with correct pronunciation. Students will identify the main setting and events.",
    teachingAid: "Textbook, Interactive TV Panel, Audio",
    homework: "1. Read the assigned passage aloud. 2. Write 5 new words with meanings."
  },
  {
    srNo: 3,
    topic: "Cheetah's Tears – Story Development",
    learningOutcome: "Students will sequence the major events of the story. Students will answer simple questions about the plot.",
    teachingAid: "Textbook, Interactive TV Panel, Event Chart",
    homework: "1. Write the events in correct order. 2. Answer 3 textual questions."
  },
  {
    srNo: 4,
    topic: "Cheetah's Tears – Characters",
    learningOutcome: "Students will identify the main characters. Students will describe characters using simple sentences.",
    teachingAid: "Textbook, Interactive TV Panel, Character Chart",
    homework: "1. Write 5 sentences about a main character. 2. List two qualities of the character."
  },
  {
    srNo: 5,
    topic: "Cheetah's Tears – Vocabulary",
    learningOutcome: "Students will understand important words from the lesson. Students will use selected words in sentences.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 new words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 6,
    topic: "Cheetah's Tears – Textual Comprehension",
    learningOutcome: "Students will answer textual questions accurately. Students will locate supporting details in the text.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 textbook questions. 2. Write two short-answer questions."
  },
  {
    srNo: 7,
    topic: "Cheetah's Tears – Central Idea & Message",
    learningOutcome: "Students will identify the central idea of the lesson. Students will explain the message in simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write the central idea in 5–6 sentences. 2. Write one message learned from the lesson."
  },
  {
    srNo: 8,
    topic: "Cheetah's Tears – Revision",
    learningOutcome: "Students will recall important events, vocabulary and characters. Students will respond to revision questions.",
    teachingAid: "Textbook, Interactive TV Panel, Quiz",
    homework: "1. Prepare 10 revision questions. 2. Revise vocabulary and answers."
  },
  {
    srNo: 9,
    topic: "Dental Health: Introduction",
    learningOutcome: "Students will explain the importance of dental health. Students will identify basic dental-health terms.",
    teachingAid: "Textbook, Interactive TV Panel, Dental Model",
    homework: "1. Write 5 points on dental health. 2. List 5 dental-health words."
  },
  {
    srNo: 10,
    topic: "Dental Health – Types of Teeth",
    learningOutcome: "Students will identify different types of teeth. Students will state the basic function of each type.",
    teachingAid: "Textbook, Interactive TV Panel, Tooth Chart",
    homework: "1. Draw and label types of teeth. 2. Write the function of each type."
  },
  {
    srNo: 11,
    topic: "Dental Health – Functions of Teeth",
    learningOutcome: "Students will explain the functions of teeth. Students will relate teeth functions to eating.",
    teachingAid: "Textbook, Interactive TV Panel, Diagram",
    homework: "1. Write functions of four types of teeth. 2. Write 5 sentences about chewing."
  },
  {
    srNo: 12,
    topic: "Dental Health – Dental Problems",
    learningOutcome: "Students will identify common dental problems. Students will explain basic causes of dental problems.",
    teachingAid: "Textbook, Interactive TV Panel, Pictures",
    homework: "1. List 5 dental problems. 2. Write causes of any three."
  },
  {
    srNo: 13,
    topic: "Dental Health – Oral Hygiene",
    learningOutcome: "Students will describe proper oral-hygiene practices. Students will explain the importance of regular brushing.",
    teachingAid: "Textbook, Interactive TV Panel, Demonstration Video",
    homework: "1. Write steps of brushing teeth. 2. Write 5 oral-hygiene rules."
  },
  {
    srNo: 14,
    topic: "Dental Health – Healthy Habits",
    learningOutcome: "Students will identify healthy habits for teeth. Students will distinguish healthy and unhealthy dental practices.",
    teachingAid: "Textbook, Interactive TV Panel, Habit Chart",
    homework: "1. List 5 healthy habits. 2. Write 3 habits you will follow."
  },
  {
    srNo: 15,
    topic: "Dental Health – Vocabulary & Comprehension",
    learningOutcome: "Students will understand key vocabulary from the text. Students will answer comprehension questions using textual evidence.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Answer 5 comprehension questions."
  },
  {
    srNo: 16,
    topic: "Dental Health – Revision",
    learningOutcome: "Students will recall major concepts of dental health. Students will answer revision questions confidently.",
    teachingAid: "Textbook, Interactive TV Panel, Quiz",
    homework: "1. Prepare 10 revision questions. 2. Revise vocabulary and key points."
  },
  {
    srNo: 17,
    topic: "Mohan and His Veena: Introduction",
    learningOutcome: "Students will identify the context of the lesson. Students will understand the main subject of the biography.",
    teachingAid: "Textbook, Interactive TV Panel, Picture",
    homework: "1. Write 5 sentences about Mohan. 2. Find 5 music-related words."
  },
  {
    srNo: 18,
    topic: "Mohan and His Veena – Early Life",
    learningOutcome: "Students will identify important events from Mohan's early life. Students will arrange early-life events in sequence.",
    teachingAid: "Textbook, Interactive TV Panel, Timeline",
    homework: "1. Write 5 points about early life. 2. Prepare a simple timeline."
  },
  {
    srNo: 19,
    topic: "Mohan and His Veena – Struggle & Dedication",
    learningOutcome: "Students will explain the role of struggle and dedication. Students will identify examples of perseverance from the text.",
    teachingAid: "Textbook, Interactive TV Panel, Timeline",
    homework: "1. Write 5 sentences on dedication. 2. Mention two examples of struggle."
  },
  {
    srNo: 20,
    topic: "Mohan and His Veena – Veena & Music",
    learningOutcome: "Students will identify the importance of the veena. Students will explain the connection between Mohan and music.",
    teachingAid: "Textbook, Interactive TV Panel, Music Images",
    homework: "1. Write 5 sentences about the veena. 2. List 5 music-related words."
  },
  {
    srNo: 21,
    topic: "Mohan and His Veena – Important Events",
    learningOutcome: "Students will identify major events in the biography. Students will sequence the events correctly.",
    teachingAid: "Textbook, Interactive TV Panel, Event Chart",
    homework: "1. Write major events in order. 2. Answer 3 event-based questions."
  },
  {
    srNo: 22,
    topic: "Mohan and His Veena – Vocabulary",
    learningOutcome: "Students will understand important vocabulary. Students will use new words in meaningful sentences.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 23,
    topic: "Mohan and His Veena – Comprehension",
    learningOutcome: "Students will answer textual questions. Students will support answers with details from the lesson.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 textbook questions. 2. Write 2 short questions with answers."
  },
  {
    srNo: 24,
    topic: "Mohan and His Veena – Central Idea & Revision",
    learningOutcome: "Students will identify the central idea. Students will summarize the lesson in simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write a short summary. 2. Write the main message of the lesson."
  },
  {
    srNo: 25,
    topic: "Call of the Hills: Introduction & Reading",
    learningOutcome: "Students will understand the setting of the lesson. Students will read the opening passage with appropriate pronunciation.",
    teachingAid: "Textbook, Interactive TV Panel, Nature Pictures",
    homework: "1. Read the passage aloud. 2. Write 5 words related to hills."
  },
  {
    srNo: 26,
    topic: "Call of the Hills – Hills & Nature",
    learningOutcome: "Students will identify natural features described in the lesson. Students will describe hills and nature using simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Pictures",
    homework: "1. Write 5 sentences about hills. 2. List 5 natural features."
  },
  {
    srNo: 27,
    topic: "Call of the Hills – Description & Imagery",
    learningOutcome: "Students will identify descriptive expressions. Students will explain simple images created by the writer.",
    teachingAid: "Textbook, Interactive TV Panel, Image Cards",
    homework: "1. Find 5 descriptive expressions. 2. Write 5 descriptive sentences."
  },
  {
    srNo: 28,
    topic: "Call of the Hills – Feelings & Emotions",
    learningOutcome: "Students will identify feelings expressed in the lesson. Students will explain the speaker's response to nature.",
    teachingAid: "Textbook, Interactive TV Panel, Emotion Chart",
    homework: "1. List 5 emotions. 2. Write how nature makes you feel."
  },
  {
    srNo: 29,
    topic: "Call of the Hills – Important Vocabulary",
    learningOutcome: "Students will understand important vocabulary. Students will use selected words in context.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 30,
    topic: "Call of the Hills – Textual Questions",
    learningOutcome: "Students will answer textual questions. Students will identify supporting details.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 textual questions. 2. Write 2 questions from the passage."
  },
  {
    srNo: 31,
    topic: "Call of the Hills – Language Practice",
    learningOutcome: "Students will use lesson vocabulary in sentences. Students will practise relevant language forms.",
    teachingAid: "Textbook, Interactive TV Panel, Language Worksheet",
    homework: "1. Complete the language exercises. 2. Write 5 original sentences."
  },
  {
    srNo: 32,
    topic: "Call of the Hills – Central Idea & Revision",
    learningOutcome: "Students will identify the central idea. Students will summarize the lesson using key points.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write a 6-sentence summary. 2. Revise vocabulary."
  },
  {
    srNo: 33,
    topic: "Rani Ki Vaav: Historical Background",
    learningOutcome: "Students will identify the historical context of Rani Ki Vaav. Students will explain why the monument is important.",
    teachingAid: "Textbook, Interactive TV Panel, Monument Pictures",
    homework: "1. Write 5 historical points. 2. Write why the monument is important."
  },
  {
    srNo: 34,
    topic: "Rani Ki Vaav – Location & Structure",
    learningOutcome: "Students will identify the location and basic structure. Students will describe its main physical features.",
    teachingAid: "Textbook, Interactive TV Panel, Map, Pictures",
    homework: "1. Locate Rani Ki Vaav on a map. 2. Write 5 structural features."
  },
  {
    srNo: 35,
    topic: "Rani Ki Vaav – Architecture",
    learningOutcome: "Students will identify major architectural features. Students will describe the design in simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Architecture Images",
    homework: "1. Write 5 architectural features. 2. Describe the structure in 6 sentences."
  },
  {
    srNo: 36,
    topic: "Rani Ki Vaav – Sculptures & Art",
    learningOutcome: "Students will identify sculptural details. Students will explain the artistic importance of the carvings.",
    teachingAid: "Textbook, Interactive TV Panel, Sculpture Images",
    homework: "1. Write 5 points about the sculptures. 2. Describe one sculpture."
  },
  {
    srNo: 37,
    topic: "Rani Ki Vaav – Heritage & Conservation",
    learningOutcome: "Students will explain the value of cultural heritage. Students will identify ways to conserve monuments.",
    teachingAid: "Textbook, Interactive TV Panel, Heritage Video",
    homework: "1. Write 5 conservation measures. 2. Write why heritage should be protected."
  },
  {
    srNo: 38,
    topic: "Rani Ki Vaav – Vocabulary",
    learningOutcome: "Students will understand important heritage-related vocabulary. Students will use new words in sentences.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 39,
    topic: "Rani Ki Vaav – Comprehension",
    learningOutcome: "Students will answer textual questions. Students will identify details about the monument.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 questions. 2. Write 2 questions with answers."
  },
  {
    srNo: 40,
    topic: "Rani Ki Vaav – Central Idea & Revision",
    learningOutcome: "Students will summarize the lesson. Students will recall historical, architectural and heritage points.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write a short summary. 2. Revise 10 key points."
  },
  {
    srNo: 41,
    topic: "The Night Train at Deoli: Introduction",
    learningOutcome: "Students will identify the setting and context. Students will understand the narrator's situation.",
    teachingAid: "Textbook, Interactive TV Panel, Train Images",
    homework: "1. Write 5 sentences about the setting. 2. List 5 travel-related words."
  },
  {
    srNo: 42,
    topic: "The Night Train at Deoli – First Reading",
    learningOutcome: "Students will read the opening part fluently. Students will identify important details from the first reading.",
    teachingAid: "Textbook, Interactive TV Panel, Audio",
    homework: "1. Read the passage aloud. 2. Write 5 new words."
  },
  {
    srNo: 43,
    topic: "The Night Train at Deoli – Story Development",
    learningOutcome: "Students will sequence the story events. Students will explain the development of the narrator's experience.",
    teachingAid: "Textbook, Interactive TV Panel, Event Chart",
    homework: "1. Write events in order. 2. Answer 3 plot questions."
  },
  {
    srNo: 44,
    topic: "The Night Train at Deoli – Main Characters",
    learningOutcome: "Students will identify the main characters. Students will describe their roles using simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Character Chart",
    homework: "1. Write 5 sentences about each main character. 2. List character qualities."
  },
  {
    srNo: 45,
    topic: "The Night Train at Deoli – Feelings & Relationships",
    learningOutcome: "Students will identify emotions in the story. Students will explain the relationship between the characters.",
    teachingAid: "Textbook, Interactive TV Panel, Emotion Chart",
    homework: "1. List 5 emotions. 2. Explain one relationship in 5 sentences."
  },
  {
    srNo: 46,
    topic: "The Night Train at Deoli – Vocabulary",
    learningOutcome: "Students will understand important vocabulary. Students will use words from the story in context.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 47,
    topic: "The Night Train at Deoli – Comprehension",
    learningOutcome: "Students will answer textual questions. Students will locate evidence in the story.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 questions. 2. Write 2 short-answer questions."
  },
  {
    srNo: 48,
    topic: "The Night Train at Deoli – Theme & Revision",
    learningOutcome: "Students will identify the theme. Students will summarize the story and recall important events.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write the theme in 5 sentences. 2. Prepare 10 revision questions."
  },
  {
    srNo: 49,
    topic: "Adolescents Speak: Introduction",
    learningOutcome: "Students will identify the meaning of adolescence. Students will recognize major areas of adolescent development.",
    teachingAid: "Textbook, Interactive TV Panel, Diagram",
    homework: "1. Define adolescence in your own words. 2. List 5 changes."
  },
  {
    srNo: 50,
    topic: "Adolescents Speak – Physical Changes",
    learningOutcome: "Students will identify common physical changes. Students will describe changes using appropriate vocabulary.",
    teachingAid: "Textbook, Interactive TV Panel, Chart",
    homework: "1. List 5 physical changes. 2. Write 5 related sentences."
  },
  {
    srNo: 51,
    topic: "Adolescents Speak – Emotional Changes",
    learningOutcome: "Students will identify common emotional changes. Students will express emotions in simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Emotion Chart",
    homework: "1. List 5 emotions. 2. Write 5 sentences about emotional changes."
  },
  {
    srNo: 52,
    topic: "Adolescents Speak – Health & Hygiene",
    learningOutcome: "Students will identify healthy hygiene practices. Students will explain why hygiene is important.",
    teachingAid: "Textbook, Interactive TV Panel, Hygiene Chart",
    homework: "1. Write 5 hygiene rules. 2. Write 5 sentences on healthy habits."
  },
  {
    srNo: 53,
    topic: "Adolescents Speak – Food & Lifestyle",
    learningOutcome: "Students will identify healthy food choices. Students will explain the importance of a balanced lifestyle.",
    teachingAid: "Textbook, Interactive TV Panel, Food Chart",
    homework: "1. Prepare a healthy food list. 2. Write 5 healthy lifestyle habits."
  },
  {
    srNo: 54,
    topic: "Adolescents Speak – Problems & Solutions",
    learningOutcome: "Students will identify common adolescent concerns. Students will suggest simple and appropriate solutions.",
    teachingAid: "Textbook, Interactive TV Panel, Problem-Solution Chart",
    homework: "1. Write 3 problems and solutions. 2. Write 5 sentences on seeking help.",
  },
  {
    srNo: 55,
    topic: "Adolescents Speak – Vocabulary & Comprehension",
    learningOutcome: "Students will understand key vocabulary. Students will answer comprehension questions from the text.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Answer 5 questions."
  },
  {
    srNo: 56,
    topic: "Adolescents Speak – Revision",
    learningOutcome: "Students will recall major concepts. Students will answer revision questions using correct terminology.",
    teachingAid: "Textbook, Interactive TV Panel, Quiz",
    homework: "1. Prepare 10 revision questions. 2. Revise vocabulary."
  },
  {
    srNo: 57,
    topic: "A Day in the Life of an Indian Fighter Pilot: Introduction",
    learningOutcome: "Students will identify the context of the lesson. Students will understand the role of a fighter pilot.",
    teachingAid: "Textbook, Interactive TV Panel, Aircraft Images",
    homework: "1. Write 5 sentences about a fighter pilot. 2. List 5 aviation words."
  },
  {
    srNo: 58,
    topic: "Fighter Pilot – Daily Routine",
    learningOutcome: "Students will identify major parts of the pilot's routine. Students will describe a routine in sequence.",
    teachingAid: "Textbook, Interactive TV Panel, Routine Chart",
    homework: "1. Write the routine in order. 2. Write 6 sentences about the routine."
  },
  {
    srNo: 59,
    topic: "Fighter Pilot – Training",
    learningOutcome: "Students will identify important training activities. Students will explain the purpose of training.",
    teachingAid: "Textbook, Interactive TV Panel, Training Images",
    homework: "1. List 5 training activities. 2. Explain why training is important."
  },
  {
    srNo: 60,
    topic: "Fighter Pilot – Courage & Discipline",
    learningOutcome: "Students will identify examples of courage and discipline. Students will explain these qualities with examples.",
    teachingAid: "Textbook, Interactive TV Panel, Value Chart",
    homework: "1. Write 5 sentences on discipline. 2. Give two examples of courage."
  },
  {
    srNo: 61,
    topic: "Fighter Pilot – Duty & Responsibility",
    learningOutcome: "Students will explain duty and responsibility. Students will identify responsibilities described in the lesson.",
    teachingAid: "Textbook, Interactive TV Panel, Concept Chart",
    homework: "1. Write 5 duties of a pilot. 2. Write 5 sentences on responsibility."
  },
  {
    srNo: 62,
    topic: "Fighter Pilot – Vocabulary",
    learningOutcome: "Students will understand aviation-related vocabulary. Students will use selected terms in sentences.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 63,
    topic: "Fighter Pilot – Comprehension",
    learningOutcome: "Students will answer textual questions. Students will identify details from the pilot's daily life.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 questions. 2. Write 2 short-answer questions."
  },
  {
    srNo: 64,
    topic: "Fighter Pilot – Central Idea & Revision",
    learningOutcome: "Students will identify the central idea. Students will summarize the lesson using key points.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write a short summary. 2. Revise key vocabulary."
  },
  {
    srNo: 65,
    topic: "Friend from the Sky: Introduction & Reading",
    learningOutcome: "Students will identify the setting and characters. Students will read the opening section with correct pronunciation.",
    teachingAid: "Textbook, Interactive TV Panel, Pictures",
    homework: "1. Read the passage aloud. 2. Write 5 new words."
  },
  {
    srNo: 66,
    topic: "Friend from the Sky – Story Development",
    learningOutcome: "Students will sequence major events. Students will explain how the story develops.",
    teachingAid: "Textbook, Interactive TV Panel, Event Chart",
    homework: "1. Write events in order. 2. Answer 3 plot questions."
  },
  {
    srNo: 67,
    topic: "Friend from the Sky – Characters",
    learningOutcome: "Students will identify the main characters. Students will describe their roles and qualities.",
    teachingAid: "Textbook, Interactive TV Panel, Character Chart",
    homework: "1. Write 5 sentences about a character. 2. List 3 qualities."
  },
  {
    srNo: 68,
    topic: "Friend from the Sky – Friendship",
    learningOutcome: "Students will identify examples of friendship. Students will explain the value of friendship from the story.",
    teachingAid: "Textbook, Interactive TV Panel, Value Chart",
    homework: "1. Write 5 sentences on friendship. 2. Give 3 qualities of a good friend."
  },
  {
    srNo: 69,
    topic: "Friend from the Sky – Feelings & Emotions",
    learningOutcome: "Students will identify emotions in the story. Students will explain how events affect the characters.",
    teachingAid: "Textbook, Interactive TV Panel, Emotion Chart",
    homework: "1. List 5 emotions. 2. Explain one emotional event."
  },
  {
    srNo: 70,
    topic: "Friend from the Sky – Vocabulary",
    learningOutcome: "Students will understand important vocabulary. Students will use new words in context.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make sentences with 5 words."
  },
  {
    srNo: 71,
    topic: "Friend from the Sky – Comprehension",
    learningOutcome: "Students will answer textual questions. Students will support answers with details from the text.",
    teachingAid: "Textbook, Interactive TV Panel, Question Cards",
    homework: "1. Answer 5 questions. 2. Write 2 questions with answers."
  },
  {
    srNo: 72,
    topic: "Friend from the Sky – Theme & Revision",
    learningOutcome: "Students will identify the theme. Students will summarize the story and revise key points.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write the theme in 5 sentences. 2. Prepare 10 revision questions."
  },
  {
    srNo: 73,
    topic: "Ecology for Peace: Introduction",
    learningOutcome: "Students will understand the meaning of ecology. Students will identify the connection between environment and peace.",
    teachingAid: "Textbook, Interactive TV Panel, Environment Pictures",
    homework: "1. Define ecology. 2. Write 5 environment-related words."
  },
  {
    srNo: 74,
    topic: "Ecology for Peace – Ecosystem",
    learningOutcome: "Students will identify basic components of an ecosystem. Students will explain relationships among living and non-living components.",
    teachingAid: "Textbook, Interactive TV Panel, Ecosystem Diagram",
    homework: "1. Draw an ecosystem. 2. Label its components."
  },
  {
    srNo: 75,
    topic: "Ecology for Peace – Environment",
    learningOutcome: "Students will identify important environmental elements. Students will explain human dependence on nature.",
    teachingAid: "Textbook, Interactive TV Panel, Environment Chart",
    homework: "1. List 5 environmental elements. 2. Write 5 sentences on dependence on nature."
  },
  {
    srNo: 76,
    topic: "Ecology for Peace – Environmental Problems",
    learningOutcome: "Students will identify major environmental problems. Students will describe their basic effects.",
    teachingAid: "Textbook, Interactive TV Panel, Problem Pictures",
    homework: "1. List 5 environmental problems. 2. Write effects of any three."
  },
  {
    srNo: 77,
    topic: "Ecology for Peace – Human Responsibility",
    learningOutcome: "Students will explain human responsibility towards nature. Students will identify responsible environmental practices.",
    teachingAid: "Textbook, Interactive TV Panel, Responsibility Chart",
    homework: "1. Write 5 responsibilities. 2. Write 5 eco-friendly practices."
  },
  {
    srNo: 78,
    topic: "Ecology for Peace – Conservation",
    learningOutcome: "Students will identify conservation methods. Students will explain why natural resources should be protected.",
    teachingAid: "Textbook, Interactive TV Panel, Conservation Video",
    homework: "1. List 5 conservation measures. 2. Write why conservation is important."
  },
  {
    srNo: 79,
    topic: "Ecology for Peace – Vocabulary & Comprehension",
    learningOutcome: "Students will understand key environmental vocabulary. Students will answer comprehension questions accurately.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Answer 5 questions."
  },
  {
    srNo: 80,
    topic: "Ecology for Peace – Central Idea & Revision",
    learningOutcome: "Students will identify the central idea. Students will summarize the relationship between ecology and peace.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write a short summary. 2. Revise 10 key points."
  },
  {
    srNo: 81,
    topic: "Valley of Flowers: Introduction",
    learningOutcome: "Students will identify the location and context of the Valley of Flowers. Students will understand why it is notable.",
    teachingAid: "Textbook, Interactive TV Panel, Map, Pictures",
    homework: "1. Locate the Valley of Flowers on a map. 2. Write 5 introductory points."
  },
  {
    srNo: 82,
    topic: "Valley of Flowers – Natural Beauty",
    learningOutcome: "Students will identify features of natural beauty. Students will describe the landscape using simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Nature Images",
    homework: "1. Write 6 descriptive sentences. 2. List 5 natural features."
  },
  {
    srNo: 83,
    topic: "Valley of Flowers – Flora",
    learningOutcome: "Students will identify important plant life. Students will describe the variety of flowers and vegetation.",
    teachingAid: "Textbook, Interactive TV Panel, Flower Images",
    homework: "1. List 10 plant/flower words. 2. Write 5 sentences on flora."
  },
  {
    srNo: 84,
    topic: "Valley of Flowers – Fauna",
    learningOutcome: "Students will identify examples of wildlife. Students will describe the importance of fauna.",
    teachingAid: "Textbook, Interactive TV Panel, Wildlife Images",
    homework: "1. List 5 animals. 2. Write 5 sentences about wildlife."
  },
  {
    srNo: 85,
    topic: "Valley of Flowers – Tourism",
    learningOutcome: "Students will identify reasons for tourism. Students will describe responsible tourism practices.",
    teachingAid: "Textbook, Interactive TV Panel, Tourism Images",
    homework: "1. Write 5 reasons to visit. 2. List 5 responsible tourism rules."
  },
  {
    srNo: 86,
    topic: "Valley of Flowers – Conservation",
    learningOutcome: "Students will explain the need for conservation. Students will identify measures for protecting the valley.",
    teachingAid: "Textbook, Interactive TV Panel, Conservation Video",
    homework: "1. Write 5 conservation measures. 2. Explain why the valley needs protection."
  },
  {
    srNo: 87,
    topic: "Valley of Flowers – Vocabulary & Comprehension",
    learningOutcome: "Students will understand key vocabulary. Students will answer comprehension questions using textual details.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Answer 5 questions."
  },
  {
    srNo: 88,
    topic: "Valley of Flowers – Central Idea & Revision",
    learningOutcome: "Students will identify the central idea. Students will summarize the lesson using key details.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write a short summary. 2. Revise key vocabulary."
  },
  {
    srNo: 89,
    topic: "The River – Reading & Recitation",
    learningOutcome: "Students will read the poem with correct rhythm and pronunciation. Students will identify the speaker and subject.",
    teachingAid: "Textbook, Interactive TV Panel, Audio",
    homework: "1. Recite the poem. 2. Write 5 difficult words."
  },
  {
    srNo: 90,
    topic: "The River – Meaning & Stanzas",
    learningOutcome: "Students will explain the meaning of each stanza. Students will identify important details in the poem.",
    teachingAid: "Textbook, Interactive TV Panel, Stanza Slides",
    homework: "1. Write stanza-wise meanings. 2. Answer 3 questions."
  },
  {
    srNo: 91,
    topic: "The River – Nature & Imagery",
    learningOutcome: "Students will identify images of nature. Students will explain how the river is presented.",
    teachingAid: "Textbook, Interactive TV Panel, Nature Images",
    homework: "1. Find 5 nature images. 2. Write 5 sentences describing a river."
  },
  {
    srNo: 92,
    topic: "The River – Vocabulary & Poetic Expressions",
    learningOutcome: "Students will understand poetic vocabulary. Students will identify important poetic expressions.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Identify 5 poetic expressions."
  },
  {
    srNo: 93,
    topic: "The River – Central Idea",
    learningOutcome: "Students will identify the central idea. Students will explain the message of the poem in simple English.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write the central idea. 2. Write the message in 5 sentences."
  },
  {
    srNo: 94,
    topic: "The Useful Plough – Reading & Recitation",
    learningOutcome: "Students will read the poem fluently. Students will recite with appropriate rhythm.",
    teachingAid: "Textbook, Interactive TV Panel, Audio",
    homework: "1. Recite the poem. 2. Write 5 new words."
  },
  {
    srNo: 95,
    topic: "The Useful Plough – Farming & Farmer",
    learningOutcome: "Students will identify the role of the plough. Students will explain its importance to farming and farmers.",
    teachingAid: "Textbook, Interactive TV Panel, Farming Pictures",
    homework: "1. Write 5 points on the plough. 2. Write 5 sentences about farmers."
  },
  {
    srNo: 96,
    topic: "The Useful Plough – Vocabulary & Central Idea",
    learningOutcome: "Students will understand important vocabulary. Students will explain the central idea of the poem.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Write the central idea."
  },
  {
    srNo: 97,
    topic: "Be the Best – Reading & Recitation",
    learningOutcome: "Students will read the poem with correct pronunciation. Students will recite it with suitable rhythm.",
    teachingAid: "Textbook, Interactive TV Panel, Audio",
    homework: "1. Recite the poem. 2. Write 5 difficult words."
  },
  {
    srNo: 98,
    topic: "Be the Best – Message & Values",
    learningOutcome: "Students will identify the message. Students will explain the values presented in the poem.",
    teachingAid: "Textbook, Interactive TV Panel, Value Chart",
    homework: "1. Write the message in 5 sentences. 2. List 5 values."
  },
  {
    srNo: 99,
    topic: "Be the Best – Vocabulary & Expression",
    learningOutcome: "Students will understand key vocabulary. Students will use selected expressions in meaningful sentences.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Make 5 sentences."
  },
  {
    srNo: 100,
    topic: "Saw the Sea – Reading & Recitation",
    learningOutcome: "Students will read the poem fluently. Students will recite with appropriate expression.",
    teachingAid: "Textbook, Interactive TV Panel, Audio",
    homework: "1. Recite the poem. 2. Write 5 new words."
  },
  {
    srNo: 101,
    topic: "Saw the Sea – Nature & Imagination",
    learningOutcome: "Students will identify images of the sea. Students will explain imaginative descriptions.",
    teachingAid: "Textbook, Interactive TV Panel, Sea Images",
    homework: "1. Find 5 nature images. 2. Write 6 sentences about the sea."
  },
  {
    srNo: 102,
    topic: "Saw the Sea – Vocabulary & Poetic Expression",
    learningOutcome: "Students will understand key vocabulary. Students will identify poetic expressions.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Write 10 words with meanings. 2. Identify 5 poetic expressions."
  },
  {
    srNo: 103,
    topic: "Saw the Sea – Central Idea & Appreciation",
    learningOutcome: "Students will identify the central idea. Students will express simple appreciation of the poem.",
    teachingAid: "Textbook, Interactive TV Panel, Mind Map",
    homework: "1. Write the central idea. 2. Write 5 sentences appreciating the poem."
  },
  {
    srNo: 104,
    topic: "Unit 12 – Poetry Revision",
    learningOutcome: "Students will recall key ideas from the poems. Students will compare themes and poetic expressions.",
    teachingAid: "Textbook, Interactive TV Panel, Quiz",
    homework: "1. Prepare 10 poetry revision questions. 2. Revise all poem vocabulary."
  },
  {
    srNo: 105,
    topic: "Full Course Revision – Prose",
    learningOutcome: "Students will recall major themes and events from prose lessons. Students will answer mixed prose questions.",
    teachingAid: "Textbook, Interactive TV Panel, Revision Slides",
    homework: "1. Revise all prose lessons. 2. Answer 10 mixed questions."
  },
  {
    srNo: 106,
    topic: "Full Course Revision – Vocabulary",
    learningOutcome: "Students will recall important vocabulary. Students will use vocabulary accurately in context.",
    teachingAid: "Textbook, Interactive TV Panel, Word Cards",
    homework: "1. Prepare a vocabulary list. 2. Make sentences with 15 words."
  },
  {
    srNo: 107,
    topic: "Full Course Revision – Comprehension",
    learningOutcome: "Students will answer unseen and textual comprehension questions. Students will identify supporting details.",
    teachingAid: "Textbook, Interactive TV Panel, Practice Worksheet",
    homework: "1. Solve one comprehension passage. 2. Answer 5 textual questions."
  },
  {
    srNo: 108,
    topic: "Full Course Revision – Poetry",
    learningOutcome: "Students will recall themes and poetic devices. Students will answer poetry-based questions.",
    teachingAid: "Textbook, Interactive TV Panel, Poetry Slides",
    homework: "1. Revise all poems. 2. Write central ideas of all poems."
  },
  {
    srNo: 109,
    topic: "Full Course Revision – Question Practice",
    learningOutcome: "Students will practise different question types. Students will write answers in clear English.",
    teachingAid: "Textbook, Interactive TV Panel, Question Bank",
    homework: "1. Solve one practice paper. 2. Write answers to 10 important questions."
  },
  {
    srNo: 110,
    topic: "Full Course Revision – Final Preparation",
    learningOutcome: "Students will consolidate the complete course. Students will demonstrate readiness through revision practice.",
    teachingAid: "Textbook, Interactive TV Panel, Final Revision Slides",
    homework: "1. Complete final revision. 2. Prepare important questions and vocabulary."
  }
];

export const STD_9_ENGLISH_ITEMS: EnglishSyllabusItem[] = STD_9_ENGLISH_RAW_DATA.map(item => ({
  srNo: item.srNo,
  chapter: getChapterFromTopic(item.topic),
  topic: item.topic,
  learningOutcome: item.learningOutcome,
  teachingAid: item.teachingAid,
  homework: item.homework,
  teachingTime: "35 મિનિટ"
}));

// STRICTLY for English (S.L.)
export const STD_9_ENGLISH_LESSONS: DatabaseRow[] = STD_9_ENGLISH_ITEMS.map(item => ({
  Standard: "9",
  Subject: "English (S.L.)",
  Chapter: item.chapter,
  Topic: item.topic,
  Learning_Outcome: item.learningOutcome,
  Teaching_Aid: item.teachingAid,
  Homework: item.homework,
  Teaching_Time: item.teachingTime || "35 મિનિટ"
}));
