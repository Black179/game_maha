export interface GameEvent {
  id: number;
  name: string;
  description: string;
  rules: string[];
}

export const events: GameEvent[] = [
  {
    id: 0,
    name: "Paper Presentation",
    description: "Present your research paper on cutting-edge technology topics to a panel of expert judges.",
    rules: ["Team of 2 members", "8 min presentation + 2 min Q&A", "PPT is mandatory", "Abstract submission required before event"],
  },
  {
    id: 1,
    name: "Poster Presentation",
    description: "Design and present a visually stunning poster showcasing your innovative ideas and research.",
    rules: ["Individual or team of 2", "Poster size: A1 format", "5 min explanation to judges", "Creativity and clarity matter"],
  },
  {
    id: 2,
    name: "Innovative Idea",
    description: "Pitch your groundbreaking idea to a panel of judges and convince them of its potential.",
    rules: ["Team of 3 members", "10 min pitch presentation", "Prototype is optional but encouraged", "Business model must be included"],
  },
  {
    id: 3,
    name: "Technical Quiz",
    description: "Test your technical knowledge across multiple domains in this thrilling quiz competition.",
    rules: ["Individual participation", "3 rounds of increasing difficulty", "Multiple choice + rapid fire rounds", "No electronic devices allowed"],
  },
  {
    id: 4,
    name: "IPL Auction",
    description: "Bid for players and build your ultimate dream cricket team in this exciting auction event!",
    rules: ["Team of 4 members", "Virtual budget will be provided", "Strategic bidding is key", "Best balanced team wins"],
  },
  {
    id: 5,
    name: "Movie Hunt",
    description: "Decode movie references, iconic dialogues, and famous scenes in this cinematic challenge.",
    rules: ["Team of 2 members", "3 exciting rounds", "Bollywood + Hollywood coverage", "Time-based scoring system"],
  },
  {
    id: 6,
    name: "Non-Technical Quiz",
    description: "General knowledge, pop culture, sports, and fun trivia — how much do you really know?",
    rules: ["Individual participation", "Buzzer round included", "Wide range of topics", "Fastest finger first format"],
  },
  {
    id: 7,
    name: "Doodle & Guess",
    description: "Draw and guess in this fast-paced creative challenge that tests your artistic and deduction skills!",
    rules: ["Team of 2 members", "One draws, one guesses", "60 seconds per round", "No letters or numbers allowed in drawings"],
  },
];
