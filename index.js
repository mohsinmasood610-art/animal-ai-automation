
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({ status: "online" });
    }

    if (url.pathname === "/idea") {
      try {
        const result = await env.AI.run(
          "@cf/google/gemma-4-26b-a4b-it",
          {
            messages: [
              {
                role: "system",
                content: "Create exactly ONE original, funny animal video idea. Return exactly four lines, with no extra text or explanations. Format: Title: ... Animal: ... Scene: ... Punchline: ... Keep each field on one line."
              },
              {
                role: "user",
                content: "Create one funny, visually engaging animal video idea for a short-form video."
              }
            ],
            chat_template_kwargs: {
              enable_thinking: false,
            },
          }
        );

        const ideaText = result.choices?.[0]?.message?.content;

        if (!ideaText) {
          return Response.json(
            { error: "AI did not return an idea." },
            { status: 502 }
          );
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
          return Response.json(
            { error: "AI response was missing one or more fields." },
            { status: 502 }
          );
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
  }
};
