
async function generateIdea(env) {
  const result = await env.AI.run(
    "@cf/google/gemma-4-26b-a4b-it",
    {
      messages: [
        {
          role: "system",
          content: "Create exactly ONE original, funny animal video idea. Return exactly four lines. Format: Title: ... Animal: ... Scene: ... Punchline: ... No extra text."
        },
        {
          role: "user",
          content: "Create one funny, visually engaging and original animal video idea."
        }
      ],
      chat_template_kwargs: {
        enable_thinking: false,
      },
    }
  );

  const ideaText = result.choices?.[0]?.message?.content;

  if (!ideaText) {
    throw new Error("AI did not return an idea.");
  }

  function extractField(name) {
    const pattern = new RegExp(
      "^\\s*(?:[-*]\\s*)?(?:\\*\\*)?" +
      name +
      "(?:\\*\\*)?:\\s*(.+?)\\s*$",
      "im"
    );

    return ideaText.match(pattern)?.[1]?.trim();
  }

  const idea = {
    title: extractField("Title"),
    animal: extractField("Animal"),
    scene: extractField("Scene"),
    punchline: extractField("Punchline")
  };

  if (Object.values(idea).some(value => !value)) {
    throw new Error("AI response is missing fields.");
  }

  await env.DB.prepare(
    `INSERT INTO ideas (title, animal, scene, punchline)
     VALUES (?, ?, ?, ?)`
  ).bind(
    idea.title,
    idea.animal,
    idea.scene,
    idea.punchline
  ).run();

  return idea;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({ status: "online" });
    }

    if (url.pathname === "/idea") {
      try {
        const idea = await generateIdea(env);

        return Response.json({
          status: "saved",
          idea
        });
      } catch (error) {
        return Response.json(
          { error: error.message },
          { status: 500 }
        );
      }
    }

    return Response.json({ status: "running" });
  },

  async scheduled(controller, env, ctx) {
    await generateIdea(env);
  }
};

