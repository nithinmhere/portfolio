/* Focus demo: people, communities and conversations. Start here to change content. Everything is made up. */
window.DATA = {
  people: {
    you: "You",
    nithin: "Nithin Mohan",
    liya: "Liya Mathew",
    helen: "Helen Roy",
    arjun: "Arjun Das",
    jason: "Jason Martin",
    anjali: "Anjali Krishna",
    sara: "Sara Khan"
  },

  /* ring: red = overdue, yellow = due soon. "due" is the checkpoint the reminder is about.
     active: someone has a goal running, so the home card shows the members.
     admin: who answers requests to join. "you" runs UIUX Study and every community you create; requests holds the people waiting there. */
  communities: [
    { id: "uiux", name: "UIUX Study", about: "Learning UI/UX design together", topic: "uiux", color: "#fff04a", active: true, admin: "you",
      requests: [{ who: "anjali", note: "I'm redesigning my portfolio and could use some company." }],
      members: [{ id: "nithin", ring: "red", due: "Color Theory" }, { id: "liya", ring: "yellow", due: "Typography" }, { id: "helen", ring: "yellow", due: "Wireframes" }, { id: "arjun" }, { id: "jason" }],
      messages: [["you", "Hey, wassup guys. How's everybody's UIUX going?", "4:45 pm"], ["liya", "Good! Color theory is done, I start typography tomorrow.", "4:46 pm"], ["you", "Nice. I'm still deciding what to focus on.", "4:48 pm"], ["liya", "Announce a goal here. We'll keep you on it.", "4:49 pm"]] },
    { id: "weight", name: "Weightloss Challenge", about: "Small steps, every day", topic: "weight", img: "group-weightloss", admin: "sara",
      members: [{ id: "sara" }, { id: "helen" }, { id: "arjun" }],
      messages: [["sara", "Evening walk done. Who else got out today?", "7:10 pm"], ["arjun", "Me! 40 minutes with the dog.", "7:18 pm"]] },
    { id: "python", name: "Python Study", about: "From syntax to a first project", topic: "code", img: "group-python", active: true, admin: "jason",
      members: [{ id: "jason", ring: "red", due: "Data Structures" }, { id: "liya", ring: "yellow", due: "Algorithms" }, { id: "helen" }],
      messages: [["helen", "Dictionaries finally make sense.", "2:05 pm"], ["liya", "Try the word count exercise next, it's a fun one.", "2:12 pm"]] },
    { id: "fitness", name: "60 days Fitness Challenge", about: "Sixty days, no excuses", topic: "fitness", color: "#cad5ff", active: true, admin: "anjali",
      members: [{ id: "arjun", ring: "red", due: "Full Body" }, { id: "anjali", ring: "yellow", due: "Step It Up" }, { id: "sara" }, { id: "helen" }, { id: "nithin" }],
      messages: [["anjali", "Day 21. My legs have opinions.", "6:30 am"], ["sara", "Rest day tomorrow, you earned it.", "6:41 am"]] },
    { id: "gate", name: "GATE Exam Prep", about: "Study group for the GATE exam", topic: "exam", color: "#ffd9b8", admin: "nithin",
      members: [{ id: "nithin" }, { id: "anjali" }],
      messages: [["anjali", "Past paper on Saturday at 10?", "9:15 pm"], ["nithin", "I'm in.", "9:20 pm"]] },
    { id: "interview", name: "Interview Prep", about: "Mock interviews every week", topic: "interview", color: "#c9f2dc", active: true, admin: "liya",
      members: [{ id: "liya", ring: "yellow", due: "Mock Interviews" }, { id: "jason" }, { id: "arjun" }],
      messages: [["jason", "Mock interview went well. Thank you all.", "5:02 pm"]] }
  ],

  /* Communities you are not in yet. The admin lets you in a few seconds after you ask. */
  discover: [
    { id: "runners", name: "Morning Runners", about: "From 5K to 10K, before breakfast", topic: "run", color: "#c9f2dc", admin: "arjun",
      members: [{ id: "arjun" }, { id: "sara" }, { id: "jason" }],
      messages: [["jason", "Who's in for Saturday at 6:30?", "8:10 pm"], ["sara", "Me. The slow group, please.", "8:14 pm"]] },
    { id: "spanish", name: "Spanish Table", about: "Speak a little every day", topic: "language", color: "#ffc9d6", admin: "helen",
      members: [{ id: "helen" }, { id: "anjali" }, { id: "liya" }],
      messages: [["liya", "I ordered a coffee in Spanish today!", "1:20 pm"], ["anjali", "Did you get what you asked for?", "1:22 pm"]] },
    { id: "books", name: "Read More Club", about: "One book a month, no spoilers", topic: "general", color: "#cad5ff", admin: "liya",
      members: [{ id: "liya" }, { id: "nithin" }, { id: "sara" }],
      messages: [["nithin", "Halfway through. No spoilers, please.", "9:40 pm"]] },
    { id: "js", name: "JavaScript Circle", about: "Small projects, shared every week", topic: "code", color: "#ffd9b8", admin: "nithin",
      members: [{ id: "nithin" }, { id: "jason" }],
      messages: [["jason", "My to-do app finally saves things.", "6:05 pm"]] }
  ],

  /* ask: someone wants to join, so the alert opens the requests */
  alerts: [
    { c: "uiux", who: "anjali", text: "asked to join UIUX Study", ask: true },
    { c: "uiux", who: "nithin", text: "is overdue on Color Theory" },
    { c: "uiux", who: "liya", text: "has Typography due tomorrow" },
    { c: "gate", who: "anjali", text: "asked about a past paper on Saturday" }
  ],

  /* The conversation from the AI chat design; the plan is worked out by logic.js */
  askFirst: "Hey, I have a goal to learn UIUX Designing in 3 months. How should I break it down?",

  /* Simulated answers from the community. {step} is the first checkpoint, {goal} the goal's name. */
  replies: {
    message: ["Nice, keep going!", "Same here. Let's check in tomorrow.", "Good point. What's your next step?", "I needed to hear that today.", "Count me in."],
    goal: ["Love this. I'll check in with you after {step}.", "“{goal}” is on my list too. Let's do it together."],
    step: ["{step} done already? Great work!", "One more down. Keep it up!"],
    finished: "You finished “{goal}”! So proud of you.",
    reminder: "Thanks for the reminder. I'll get {step} done today.",
    welcome: "Thanks for adding me! What are we aiming for?",
    letIn: "Welcome! Tell us what you're working on.",
    admitted: "Thanks for letting me in! Happy to be here.",
    asking: "Could I join? I'd like to work on this too."
  },

  chips: {
    uiux: ["Learn UI/UX in 3 months", "Redesign one app in 2 weeks"], code: ["Learn Python in 8 weeks", "Build a small app in 1 month"],
    weight: ["Lose weight in 2 months", "Walk daily for 30 days"], fitness: ["Get fit in 60 days", "Gym habit in 4 weeks"],
    exam: ["Pass the exam in 3 months", "Weak topics in 2 weeks"], interview: ["Prepare for interviews in 4 weeks", "Fix my resume in 5 days"],
    run: ["Run 5K in 8 weeks", "Run 10K in 3 months"], language: ["Learn Spanish in 3 months", "Speak French in 12 weeks"],
    general: ["Learn guitar in 6 weeks", "Read more in 30 days"]
  },
  followUps: ["Make it shorter", "Add a step", "Any resources?"]
};
