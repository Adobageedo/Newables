# Tech Case Study

Weather is one of the main drivers of a building's heating & cooling needs. We are exploring conversational interfaces that let our users explore data in natural language, with answers coming back as **charts** rather than walls of text.

The case study proposed to the candidate is to build a **chat page where the user talks to an LLM** and can ask for **real, live weather data**, which comes back as a **chart displayed directly in the conversation**.

**Requirements**

- A chat page where the user converses with an LLM
- The user can ask for weather data about any location & period in natural language (e.g. *"How will temperatures evolve in Lyon this week?"*, *"Compare the rainfall in Paris and Marseille over the last 3 days"*)
- Weather data is fetched live from an external API. We suggest [Open-Meteo](https://open-meteo.com/en/docs) (free, no API key needed). Note : The forecast API covers **up to 16 days ahead** (7 by default) and **up to 92 days in the past** (older data requiring the separate [Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)). Requests outside of what you support should be handled gracefully.
- Weather answers are rendered as a chart within the conversation (not only as text)
- The page should be **performant**
- Code should be written in **TypeScript**. Apart from that, you are free to use any technology (framework, libraries, LLM provider, SDKs…). The AI SDK is recommended.

**Bonus** (not required)

- The chart shapes (type, series, axes…) are decided by the LLM depending on the question
- Ability to create a new chat, list previous chats, delete a previous chat
- An authentication layer
- The application backend and database are hosted in the cloud

**Deliverables**

- A **GitHub repository** containing the source code of the application, with a README explaining how to run it
- A running application (locally, or a hosted URL if you tackle the cloud bonus)

**Rules of the Case study session**

- You’ll have a **1-hour live session** with Thomas Aribart, the CTO of Newable (these instructions are to be shared a few days before the interview).
- You should expect to spend **less than 4 hours** working on the case study before the session.
- If you have any questions before the session, you can reach out to [thomas@newable.energy](mailto:thomas@newable.energy).
- You are free to use **any tools, libraries, or methods** you think are best suited to solve the problem. **AI-assisted coding is allowed**, as long as you can explain and defend the code you deliver.
- An **Anthropic API key** can be provided upon request if you need one.
- During the session:
    - **Bring your own laptop** to the interview.
    - You’ll need to **demo your application and walk us through your code**.
    - After the demo, there will be a **technical discussion** to dive deeper into your solution (architecture choices, trade-offs, performance, what you would do with more time…).
    - You will **share your GitHub repository** for review.