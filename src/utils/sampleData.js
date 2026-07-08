/**
 * Sample WhatsApp chat data for testing WrapChat utilities.
 * Contains realistic logs with system messages, multi-line texts, media, emojis, and day/night variations.
 */

const chatSessions = [
  // --- Day 1: Setup & Morning Chit-Chat ---
  {
    date: { day: 1, month: 5, year: 2026, hour: 9, minute: 30 },
    messages: [
      { sender: null, content: "Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them." },
      { sender: null, content: "Alex created group \"WrapChat Devs\"" },
      { sender: "Alex", content: "Hey Sam! Welcome to the official group chat." },
      { sender: "Sam", content: "Hey! Glad you finally set this up. We needed a place to coordinate." },
      { sender: "Alex", content: "Exactly. Did you get the design files I sent yesterday?" },
      { sender: "Sam", content: "Yes! They look amazing. I really like the new dark mode theme." },
      { sender: "Alex", content: "Awesome, I spent all night tweaking the colors. Glad it paid off." }
    ]
  },
  
  // --- Day 1: Afternoon Coding Session (Quick replies) ---
  {
    date: { day: 1, month: 5, year: 2026, hour: 14, minute: 15 },
    messages: [
      { sender: "Sam", content: "Hey, are you working on the parser?" },
      { sender: "Alex", content: "Yeah, just trying to get the date regex right." },
      { sender: "Sam", content: "Nice." },
      { sender: "Alex", content: "It's tricky because of different locales." },
      { sender: "Sam", content: "Tell me about it." },
      { sender: "Sam", content: "Let me know when you commit the changes." },
      { sender: "Alex", content: "Will do. Should be in about 10 mins." },
      { sender: "Sam", content: "Cool, I'll pull the code then." },
      { sender: "Alex", content: "Done! Check now." },
      { sender: "Sam", content: "Got it! Testing now." }
    ]
  },

  // --- Day 1: Late Night Catch-Up (Late Night & Emotional Vibe) ---
  {
    date: { day: 1, month: 5, year: 2026, hour: 23, minute: 40 },
    messages: [
      { sender: "Alex", content: "Hey... you still awake?" },
      { sender: "Sam", content: "Yeah, just reading in bed. What's on your mind?" },
      { sender: "Alex", content: "Just thinking about how fast this year is going. Feels like yesterday we were just planning the project." },
      { sender: "Sam", content: "I know right! It's wild how time flies when you're busy." },
      { sender: "Alex", content: "Yeah. Honestly, I'm just really grateful we're working on this together. You're the best coding partner ever ❤️" },
      { sender: "Sam", content: "Aww Alex! That's so sweet. I feel exactly the same way 😍" },
      { sender: "Sam", content: "We make a killer team. Love working with you! 💕" },
      { sender: "Alex", content: "Love you too buddy! Seriously, couldn't do this without you." },
      { sender: "Sam", content: "Same here. I miss our late-night coffee shop runs though. We need to do that soon!" },
      { sender: "Alex", content: "Yes! Definitely next week. Let's make it a priority." },
      { sender: "Sam", content: "Deal. Now go to sleep, we have lots of bugs to squash tomorrow! 😴" },
      { sender: "Alex", content: "Haha alright. Goodnight! 🌙" },
      { sender: "Sam", content: "Goodnight! ✨" }
    ]
  },

  // --- Day 2: Meme Sharing & Media (Chaotic/Media Vibe) ---
  {
    date: { day: 2, month: 5, year: 2026, hour: 11, minute: 0 },
    messages: [
      { sender: "Alex", content: "Oh my god look at this 😂" },
      { sender: "Alex", content: "<Media omitted>" },
      { sender: "Sam", content: "NO WAY HAHAHA 💀" },
      { sender: "Sam", content: "That is literally our compiler when we run it for the first time." },
      { sender: "Alex", content: "Right?! '0 errors, 492 warnings' and we just ignore them." },
      { sender: "Sam", content: "<Media omitted>" },
      { sender: "Alex", content: "LOL where did you find that sticker?" },
      { sender: "Sam", content: "I have a collection of coding memes. It's my pride and joy." },
      { sender: "Alex", content: "Please share the sticker pack link!" },
      { sender: "Sam", content: "Sending now..." },
      { sender: "Sam", content: "<Media omitted>" }
    ]
  },

  // --- Day 2: Multi-line message (The Novelist style) ---
  {
    date: { day: 2, month: 5, year: 2026, hour: 16, minute: 20 },
    messages: [
      { sender: "Alex", content: "Hey Sam, here is the roadmap for the next sprint:\n- Integrate iTunes Search API\n- Implement local caching for offline states\n- Set up the main dashboard view\n- Add chart components for weekly distributions" },
      { sender: "Sam", content: "Thanks for writing this down. I'll take the iTunes API and caching.\nCan you handle the dashboard and charts?" },
      { sender: "Alex", content: "Sounds like a plan. I already found a good React Native charting library we can use." },
      { sender: "Sam", content: "Awesome. I will start on the fetch functions now." }
    ]
  },

  // --- Day 3: General Upbeat and Weekend Planning ---
  {
    date: { day: 3, month: 5, year: 2026, hour: 10, minute: 5 },
    messages: [
      { sender: "Sam", content: "Good morning! Hope you slept well. ☀️" },
      { sender: "Alex", content: "Morning! Yes, slept like a log. Ready for today!" },
      { sender: "Sam", content: "Awesome! Are we still on for lunch this Sunday?" },
      { sender: "Alex", content: "Definitely. I'm craving that pizza place we went to last month." },
      { sender: "Sam", content: "Oh yes! Their garlic knots are out of this world." },
      { sender: "Alex", content: "Agreed. Let's aim for 1:00 PM?" },
      { sender: "Sam", content: "Sounds perfect. I'll invite Jess too, she wanted to catch up." },
      { sender: "Alex", content: "Great idea! The more the merrier. 🍕🎉" }
    ]
  },

  // --- Day 3: Night Chatting (Chill & Deep) ---
  {
    date: { day: 3, month: 5, year: 2026, hour: 23, minute: 15 },
    messages: [
      { sender: "Sam", content: "Listening to this new lofi playlist while coding. It's so chill." },
      { sender: "Alex", content: "Link please! I need some background noise." },
      { sender: "Sam", content: "Here it is. Let me know if you like it." },
      { sender: "Sam", content: "<Media omitted>" },
      { sender: "Alex", content: "Ooh, the artwork looks very retro. Listening now." },
      { sender: "Alex", content: "Wow, this is perfect. Definitely adding it to my study rotation." },
      { sender: "Sam", content: "Right? The piano loops are beautiful." },
      { sender: "Alex", content: "Yeah. Makes debugging feel less stressful." },
      { sender: "Sam", content: "Exactly. It's pure cozy vibes." }
    ]
  },

  // --- Day 4: Novelist explanation ---
  {
    date: { day: 4, month: 5, year: 2026, hour: 13, minute: 45 },
    messages: [
      {
        sender: "Alex",
        content: "So I was looking at the user database issue. Here's what's happening. The relational mapper is trying to resolve the query before the connection pool is fully initialized. Because of this, it throws a connection timeout error. To fix this, I think we should create an initialization wrapper that waits for the pool's healthy event. Once that's ready, we resolve the database singleton and allow client components to start executing their queries. What do you think?"
      },
      {
        sender: "Sam",
        content: "Oh wow, that makes total sense. I was wondering why we got those intermittent crashes during startup. Your wrapper approach is clean. Let's merge it."
      }
    ]
  },

  // --- Day 5: Late Night & Romantic ---
  {
    date: { day: 5, month: 5, year: 2026, hour: 23, minute: 58 },
    messages: [
      { sender: "Sam", content: "I miss our trips to the beach. Remember that time we got lost in the sand dunes?" },
      { sender: "Alex", content: "Omg yes! We walked for two hours in the wrong direction." },
      { sender: "Sam", content: "And then we found that little seafood shack with the best lobster rolls!" },
      { sender: "Alex", content: "Honestly, that was one of the best weekends of my life. I miss you and those beach walks ❤️" },
      { sender: "Sam", content: "Miss you too! We are definitely going back this summer. No excuses 😍" },
      { sender: "Alex", content: "Yes! Let's book the hotel early. Love you, goodnight!" },
      { sender: "Sam", content: "Love you too, sweet dreams! 💕😴" }
    ]
  },

  // --- Day 6: Quick Fire Spam (High Tempo) ---
  {
    date: { day: 6, month: 5, year: 2026, hour: 15, minute: 30 },
    messages: [
      { sender: "Alex", content: "Hey" },
      { sender: "Sam", content: "Yo" },
      { sender: "Alex", content: "Did you pull the main branch?" },
      { sender: "Sam", content: "Yeah just now" },
      { sender: "Alex", content: "Does it run?" },
      { sender: "Sam", content: "Checking" },
      { sender: "Sam", content: "Wait" },
      { sender: "Sam", content: "Got error" },
      { sender: "Alex", content: "What error?" },
      { sender: "Sam", content: "Something about package lock" },
      { sender: "Alex", content: "Run npm install again" },
      { sender: "Sam", content: "Ah ok" },
      { sender: "Sam", content: "Working now!" },
      { sender: "Alex", content: "Awesome" }
    ]
  }
];

// Replicate sessions to scale the chat to ~500 lines while maintaining realistic data structures
function generateSampleChatLog() {
  let log = "";
  let currentSessionIndex = 0;
  
  // We want to generate roughly 20-25 days worth of chats to reach ~500 lines.
  // We will loop through our predefined sessions, incrementing the dates realistically.
  let targetYear = 2026;
  let targetMonth = 5; // May
  let targetDay = 1;

  let totalLines = 0;
  
  while (totalLines < 500) {
    const sessionTemplate = chatSessions[currentSessionIndex % chatSessions.length];
    
    // Format the header date
    const dayStr = String(targetDay).padStart(2, '0');
    const monthStr = String(targetMonth).padStart(2, '0');
    const yearStr = String(targetYear);
    
    let currentHour = sessionTemplate.date.hour;
    let currentMinute = sessionTemplate.date.minute;
    
    for (const msg of sessionTemplate.messages) {
      // Small randomized increments to keep time fluid within the session
      currentMinute += Math.floor(Math.random() * 4) + 1;
      if (currentMinute >= 60) {
        currentMinute -= 60;
        currentHour = (currentHour + 1) % 24;
      }
      
      const hourStr = String(currentHour).padStart(2, '0');
      const minStr = String(currentMinute).padStart(2, '0');
      
      const dateHeader = `${dayStr}/${monthStr}/${yearStr}, ${hourStr}:${minStr} - `;
      
      if (msg.sender === null) {
        // System message
        const systemLine = `${dateHeader}${msg.content}\n`;
        log += systemLine;
        totalLines += systemLine.split('\n').length - 1;
      } else {
        // Standard message (could be multi-line)
        const contentLines = msg.content.split('\n');
        const firstLine = `${dateHeader}${msg.sender}: ${contentLines[0]}\n`;
        log += firstLine;
        totalLines++;
        
        for (let i = 1; i < contentLines.length; i++) {
          const continuationLine = `${contentLines[i]}\n`;
          log += continuationLine;
          totalLines++;
        }
      }
    }
    
    // Increment day and move to next session template
    targetDay++;
    if (targetDay > 28) {
      targetDay = 1;
      targetMonth++;
    }
    currentSessionIndex++;
  }
  
  return log;
}

export const sampleChatLog = generateSampleChatLog();
